import os
from typing import List, Dict, Optional
from dotenv import load_dotenv
from google import genai
from google.genai import types
from google.genai.errors import APIError

load_dotenv()

DEFAULT_SYSTEM_PROMPT = (
    "You are VoxAI, a helpful, articulate, and intelligent AI voice and text assistant. "
    "Provide clear, accurate, well-structured answers that read naturally when spoken aloud "
    "while remaining thorough and practical in text."
)


class AIServiceError(Exception):
    """Domain-level error raised when Gemini AI generation fails."""

    def __init__(self, message: str, status_code: int = 500, error_code: str = "AI_SERVICE_ERROR"):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.error_code = error_code


class AIService:
    """Handles Google Gen AI client initialization and multi-turn response generation."""

    def __init__(self) -> None:
        self.api_key = os.getenv("GEMINI_API_KEY", "").strip()
        self.model = os.getenv("GEMINI_MODEL", "gemini-3.8-flash").strip() or "gemini-3.8-flash"
        self._client: Optional[genai.Client] = None

    def is_configured(self) -> bool:
        return bool(self.api_key) and self.api_key != "your_gemini_api_key_here"

    def _get_client(self) -> genai.Client:
        if not self.is_configured():
            raise AIServiceError(
                message="GEMINI_API_KEY is not configured on the backend server. Please set it in backend/.env.",
                status_code=503,
                error_code="MISSING_API_KEY",
            )
        if self._client is None:
            self._client = genai.Client(api_key=self.api_key)
        return self._client

    def generate_reply(
        self,
        history_messages: List[Dict[str, str]],
        system_prompt: Optional[str] = None,
    ) -> tuple[str, str]:
        """Generate a response from Gemini using prior conversation context."""
        client = self._get_client()
        sys_instruction = (system_prompt or "").strip() or DEFAULT_SYSTEM_PROMPT

        contents: List[types.Content] = []
        for msg in history_messages:
            role = msg.get("role")
            text = (msg.get("content") or "").strip()
            if not text:
                continue
            gemini_role = "model" if role == "assistant" else "user"
            contents.append(
                types.Content(
                    role=gemini_role,
                    parts=[types.Part.from_text(text=text)],
                )
            )

        if not contents:
            raise AIServiceError(
                message="No valid message content found to send to Gemini.",
                status_code=400,
                error_code="EMPTY_CONVERSATION",
            )

        try:
            response = client.models.generate_content(
                model=self.model,
                contents=contents,
                config=types.GenerateContentConfig(
                    system_instruction=sys_instruction,
                ),
            )
            reply_text = (response.text or "").strip()
            if not reply_text:
                raise AIServiceError(
                    message="The Gemini model returned an empty response.",
                    status_code=502,
                    error_code="EMPTY_AI_RESPONSE",
                )
            return reply_text, self.model
        except APIError as exc:
            code = getattr(exc, "code", 502) or 502
            msg = getattr(exc, "message", str(exc))
            if code in (401, 403):
                raise AIServiceError(
                    message="Invalid or unauthorized GEMINI_API_KEY. Check your key in backend/.env.",
                    status_code=401,
                    error_code="GEMINI_AUTH_ERROR",
                ) from exc
            if code == 429:
                raise AIServiceError(
                    message="Gemini rate limit or quota reached. Please wait a moment and try again.",
                    status_code=429,
                    error_code="GEMINI_RATE_LIMIT",
                ) from exc
            raise AIServiceError(
                message=f"Gemini API error ({code}): {msg}",
                status_code=502,
                error_code="GEMINI_API_ERROR",
            ) from exc
        except AIServiceError:
            raise
        except Exception as exc:
            raise AIServiceError(
                message="Unable to generate response from Gemini. Check your network and API key.",
                status_code=500,
                error_code="INTERNAL_AI_ERROR",
            ) from exc
