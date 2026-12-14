import uuid
from fastapi import APIRouter, HTTPException
from models import (
    add_message_record,
    create_conversation_record,
    get_conversation_messages,
    get_conversation_record,
    update_conversation_title,
)
from schemas import ChatRequest, ChatResponse, HealthResponse, MessageItem
from services.ai_service import AIService, AIServiceError

router = APIRouter(prefix="/api", tags=["Chat & Health"])
ai_service = AIService()


@router.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    """Verify backend availability and Gemini API configuration status."""
    return HealthResponse(
        status="ok",
        service="VoxAI Voice Chatbot Backend",
        gemini_configured=ai_service.is_configured(),
        model=ai_service.model,
    )


@router.post("/chat", response_model=ChatResponse)
def send_chat_message(payload: ChatRequest) -> ChatResponse:
    """Persist user message, generate contextual Gemini response, and save assistant reply."""
    conv_id = payload.conversation_id

    if conv_id:
        existing = get_conversation_record(conv_id)
        if not existing:
            raise HTTPException(status_code=404, detail=f"Conversation '{conv_id}' not found.")
    else:
        conv_id = str(uuid.uuid4())
        auto_title = payload.message[:42] + ("..." if len(payload.message) > 42 else "")
        create_conversation_record(conv_id=conv_id, title=auto_title)

    user_msg = add_message_record(
        msg_id=str(uuid.uuid4()),
        conv_id=conv_id,
        role="user",
        content=payload.message,
    )

    current_conv = get_conversation_record(conv_id)
    if current_conv and current_conv["title"] == "New Chat":
        derived_title = payload.message[:42] + ("..." if len(payload.message) > 42 else "")
        update_conversation_title(conv_id, derived_title)

    context_history = get_conversation_messages(conv_id=conv_id, limit=20)

    try:
        assistant_reply, used_model = ai_service.generate_reply(
            history_messages=context_history,
            system_prompt=payload.system_prompt,
        )
    except AIServiceError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.message) from exc

    assistant_msg = add_message_record(
        msg_id=str(uuid.uuid4()),
        conv_id=conv_id,
        role="assistant",
        content=assistant_reply,
    )

    refreshed_conv = get_conversation_record(conv_id)
    final_title = refreshed_conv["title"] if refreshed_conv else "Chat"

    return ChatResponse(
        conversation_id=conv_id,
        conversation_title=final_title,
        user_message=MessageItem(**user_msg),
        assistant_message=MessageItem(**assistant_msg),
        model=used_model,
    )
