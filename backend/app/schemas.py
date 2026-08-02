from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime

class MessageBase(BaseModel):
    role: str
    content: str
    artifact_type: Optional[str] = None
    artifact_content: Optional[str] = None

class MessageCreate(MessageBase):
    pass

class MessageOut(MessageBase):
    id: int
    session_id: str
    created_at: datetime

    class Config:
        from_attributes = True

class ChatSessionBase(BaseModel):
    title: str

class ChatSessionCreate(ChatSessionBase):
    id: Optional[str] = None

class ChatSessionOut(ChatSessionBase):
    id: str
    created_at: datetime

    class Config:
        from_attributes = True

class ChatSessionDetail(ChatSessionOut):
    messages: List[MessageOut] = []

    class Config:
        from_attributes = True

class PromptRequest(BaseModel):
    content: str
    provider: str = Field(..., description="Provider: 'openai' or 'groq'")

class ProviderStatus(BaseModel):
    provider: str
    available: bool
    error_message: Optional[str] = None
