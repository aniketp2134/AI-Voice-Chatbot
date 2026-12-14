from typing import List, Literal, Optional
from pydantic import BaseModel, Field, field_validator


class HealthResponse(BaseModel):
    status: str
    service: str
    gemini_configured: bool
    model: str


class ChatRequest(BaseModel):
    message: str = Field(..., min_length=1, max_length=4000, description="User prompt or voice transcript")
    conversation_id: Optional[str] = Field(default=None, max_length=100)
    system_prompt: Optional[str] = Field(default=None, max_length=1500)

    @field_validator("message")
    @classmethod
    def validate_message_not_blank(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Message cannot be empty or whitespace only.")
        return trimmed


class MessageItem(BaseModel):
    id: str
    conversation_id: str
    role: Literal["user", "assistant", "system"]
    content: str
    created_at: str


class ChatResponse(BaseModel):
    conversation_id: str
    conversation_title: str
    user_message: MessageItem
    assistant_message: MessageItem
    model: str


class ConversationCreateRequest(BaseModel):
    title: Optional[str] = Field(default="New Chat", max_length=120)


class ConversationRenameRequest(BaseModel):
    title: str = Field(..., min_length=1, max_length=120)

    @field_validator("title")
    @classmethod
    def validate_title(cls, value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise ValueError("Conversation title cannot be empty.")
        return trimmed


class ConversationSummary(BaseModel):
    id: str
    title: str
    created_at: str
    updated_at: str
    message_count: int = 0


class ConversationDetail(BaseModel):
    id: str
    title: str
    created_at: str
    updated_at: str
    messages: List[MessageItem] = []


class ErrorResponse(BaseModel):
    detail: str
    error_code: str
