import re
from typing import List


class SpeechService:
    """Prepares assistant responses for clean Text-to-Speech synthesis."""

    @staticmethod
    def clean_for_speech(text: str) -> str:
        """Remove markdown code blocks, inline backticks, and excessive symbols for natural speech."""
        if not text:
            return ""
        cleaned = re.sub(r"```[\s\S]*?```", " Code snippet omitted for speech. ", text)
        cleaned = re.sub(r"`([^`]+)`", r"\1", cleaned)
        cleaned = re.sub(r"[#*_~]+", "", cleaned)
        cleaned = re.sub(r"\s+", " ", cleaned).strip()
        return cleaned

    @staticmethod
    def chunk_text(text: str, max_chars: int = 450) -> List[str]:
        """Split long text into sentence-aware chunks for reliable browser speech synthesis."""
        prepared = SpeechService.clean_for_speech(text)
        if not prepared:
            return []
        if len(prepared) <= max_chars:
            return [prepared]

        sentences = re.split(r"(?<=[.!?])\s+", prepared)
        chunks: List[str] = []
        current = ""

        for sentence in sentences:
            if len(current) + len(sentence) + 1 <= max_chars:
                current = f"{current} {sentence}".strip()
            else:
                if current:
                    chunks.append(current)
                current = sentence[:max_chars]

        if current:
            chunks.append(current)
        return chunks
