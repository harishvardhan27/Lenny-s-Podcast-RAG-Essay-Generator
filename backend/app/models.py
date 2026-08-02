import uuid
from sqlalchemy import Column, String, DateTime, ForeignKey, Integer, Text, func
from sqlalchemy.orm import relationship
from .database import Base

class ChatSession(Base):
    __tablename__ = "chat_sessions"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    title = Column(String(255), nullable=False)
    created_at = Column(DateTime, server_default=func.now())

    # Relationship to Messages
    messages = relationship("Message", back_populates="session", cascade="all, delete-orphan")

class Message(Base):
    __tablename__ = "messages"

    id = Column(Integer, primary_key=True, autoincrement=True)
    session_id = Column(String(36), ForeignKey("chat_sessions.id", ondelete="CASCADE"), nullable=False)
    role = Column(String(50), nullable=False)  # 'user' or 'assistant'
    content = Column(Text, nullable=False)
    
    # Simple artifact generation support
    artifact_type = Column(String(50), nullable=True)  # 'html' or 'markdown' or None
    artifact_content = Column(Text, nullable=True)
    
    created_at = Column(DateTime, server_default=func.now())

    # Back relation to ChatSession
    session = relationship("ChatSession", back_populates="messages")
