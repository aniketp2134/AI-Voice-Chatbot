import uuid
from typing import List
from fastapi import APIRouter, HTTPException
from models import (
    create_conversation_record,
    delete_conversation_record,
    get_conversation_record,
    list_conversation_records,
    update_conversation_title,
)
from schemas import (
    ConversationCreateRequest,
    ConversationDetail,
    ConversationRenameRequest,
    ConversationSummary,
)

router = APIRouter(prefix="/api/conversations", tags=["Conversations"])


@router.get("", response_model=List[ConversationSummary])
def get_conversations() -> List[ConversationSummary]:
    """Retrieve all saved conversations ordered by most recently updated."""
    records = list_conversation_records()
    return [ConversationSummary(**item) for item in records]


@router.post("", response_model=ConversationDetail, status_code=201)
def create_conversation(payload: ConversationCreateRequest) -> ConversationDetail:
    """Create a new conversation thread."""
    conv_id = str(uuid.uuid4())
    record = create_conversation_record(conv_id=conv_id, title=payload.title or "New Chat")
    return ConversationDetail(**record)


@router.get("/{conversation_id}", response_model=ConversationDetail)
def get_conversation(conversation_id: str) -> ConversationDetail:
    """Retrieve a specific conversation along with its full message history."""
    record = get_conversation_record(conversation_id)
    if not record:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return ConversationDetail(**record)


@router.patch("/{conversation_id}", response_model=ConversationDetail)
def rename_conversation(conversation_id: str, payload: ConversationRenameRequest) -> ConversationDetail:
    """Rename an existing conversation."""
    updated = update_conversation_title(conversation_id, payload.title)
    if not updated:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return ConversationDetail(**updated)


@router.delete("/{conversation_id}", status_code=200)
def delete_conversation(conversation_id: str) -> dict:
    """Delete a conversation and its associated messages."""
    deleted = delete_conversation_record(conversation_id)
    if not deleted:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    return {"status": "deleted", "id": conversation_id}
