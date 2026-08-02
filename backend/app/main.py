import re
from fastapi import FastAPI, Depends, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from .database import engine, Base, get_db
from .models import ChatSession, Message
from .schemas import (
    ChatSessionOut,
    ChatSessionDetail,
    MessageOut,
    PromptRequest,
    ProviderStatus
)
from .llm import get_llm_provider, LLMProviderError
from .rag import RAGService
from .seed import seed_knowledge_base

# Initialize FastAPI application
app = FastAPI(title="Lenny's Podcast RAG & Essay Generator API")

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # For local development simplicity
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize Database tables
@app.on_event("startup")
def startup_event():
    Base.metadata.create_all(bind=engine)

def is_essay_request(prompt: str) -> bool:
    """Helper to detect if the prompt requests an essay or Ship30for30 style."""
    essay_keywords = ["essay", "ship30for30", "ship 30", "long-form", "write 1200", "write 1300"]
    prompt_lower = prompt.lower()
    return any(kw in prompt_lower for kw in essay_keywords)

def extract_artifact(text: str) -> tuple[Optional[str], Optional[str]]:
    """Helper to detect and extract HTML or Markdown code blocks."""
    # Look for html block
    html_match = re.search(r"```html\s*(.*?)\s*```", text, re.DOTALL | re.IGNORECASE)
    if html_match:
        return "html", html_match.group(1).strip()
    
    # Look for markdown block
    md_match = re.search(r"```markdown\s*(.*?)\s*```", text, re.DOTALL | re.IGNORECASE)
    if md_match:
        return "markdown", md_match.group(1).strip()

    # Raw HTML detection fallback
    trimmed = text.strip()
    if trimmed.startswith("<!DOCTYPE html>") or (trimmed.startswith("<html") and trimmed.endswith("</html>")):
        return "html", trimmed

    return None, None

@app.get("/api/health", response_model=List[ProviderStatus])
def health_check():
    """Verify backend connectivity and LLM availability."""
    statuses = []
    
    # Check OpenAI
    openai_available = False
    openai_error = None
    try:
        provider = get_llm_provider("openai")
        openai_available = provider.is_available()
        if not openai_available:
            openai_error = "OpenAI client initialized but connection failed or key invalid."
    except Exception as e:
        openai_error = str(e)
    statuses.append(ProviderStatus(provider="openai", available=openai_available, error_message=openai_error))

    # Check Groq
    groq_available = False
    groq_error = None
    try:
        provider = get_llm_provider("groq")
        groq_available = provider.is_available()
        if not groq_available:
            groq_error = "Groq client initialized but connection failed or key invalid."
    except Exception as e:
        groq_error = str(e)
    statuses.append(ProviderStatus(provider="groq", available=groq_available, error_message=groq_error))

    return statuses

@app.get("/api/sessions", response_model=List[ChatSessionOut])
def list_sessions(db: Session = Depends(get_db)):
    """Retrieve all chat sessions sorted by creation time."""
    return db.query(ChatSession).order_by(ChatSession.created_at.desc()).all()

@app.post("/api/sessions", response_model=ChatSessionOut)
def create_session(db: Session = Depends(get_db)):
    """Create a new chat session with a default title."""
    session = ChatSession(title="New Chat")
    db.add(session)
    db.commit()
    db.refresh(session)
    return session

@app.get("/api/sessions/{session_id}", response_model=ChatSessionDetail)
def get_session_detail(session_id: str, db: Session = Depends(get_db)):
    """Retrieve detail of a specific chat session including its messages."""
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")
    return session

@app.delete("/api/sessions/{session_id}")
def delete_session(session_id: str, db: Session = Depends(get_db)):
    """Delete a chat session."""
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")
    db.delete(session)
    db.commit()
    return {"message": "Chat session deleted"}

@app.post("/api/seed")
def trigger_seed(provider: str = "openai"):
    """Trigger the knowledge base document ingest and embedding creation."""
    try:
        count = seed_knowledge_base(provider)
        return {"status": "success", "chunks_seeded": count}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/sessions/{session_id}/messages", response_model=MessageOut)
def send_message(session_id: str, payload: PromptRequest, db: Session = Depends(get_db)):
    """Accept user prompt, query vector search, generate LLM response and store history."""
    session = db.query(ChatSession).filter(ChatSession.id == session_id).first()
    if not session:
        raise HTTPException(status_code=404, detail="Chat session not found")

    provider_name = payload.provider.lower()
    
    # 1. Instantiate the chosen LLM provider
    try:
        llm = get_llm_provider(provider_name)
    except ValueError as ve:
        raise HTTPException(status_code=400, detail=str(ve))

    # Check if active LLM provider is available
    if not llm.is_available():
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"The selected provider ({provider_name.upper()}) is currently offline or unavailable. Please check configuration."
        )

    # 2. Save user message to database
    user_msg = Message(session_id=session_id, role="user", content=payload.content)
    db.add(user_msg)
    db.commit()
    db.refresh(user_msg)

    # Update session title if it is currently "New Chat"
    if session.title == "New Chat":
        words = payload.content.split()
        session.title = " ".join(words[:5]) + ("..." if len(words) > 5 else "")
        db.add(session)
        db.commit()

    # 3. Knowledge Base Retrieval (RAG)
    rag = RAGService()
    context = ""
    try:
        # Generate query embedding
        query_emb = llm.generate_embedding(payload.content)
        # Search ChromaDB
        results = rag.query_similar(provider_name, query_emb, top_k=4)
        if results:
            context = "\n\n".join([f"Source: {res['metadata'].get('source')}\nContent: {res['text']}" for res in results])
    except Exception as e:
        print(f"RAG search skipped due to error: {e}")
        # We degrade gracefully if ChromaDB has no data or embedding fails
        context = ""

    # 4. Construct System Prompt & User Request
    system_prompt = (
        "You are a helpful assistant specialized in answering questions about Lenny's Podcast. "
        "You MUST answer the user's questions using ONLY the provided Transcript Context. "
        "Do not use any outside knowledge. If the answer is not mentioned in the context, "
        "you MUST state explicitly: 'I cannot find the answer to this question in the Lenny podcast transcripts.'\n\n"
        f"--- TRANSCRIPT CONTEXT ---\n{context if context else 'No context available.'}\n--------------------------"
    )

    # Check if Ship30for30 Essay Generator is requested
    essay_requested = is_essay_request(payload.content)
    if essay_requested:
        system_prompt += (
            "\n\n[SHIP30FOR30 ESSAY INSTRUCTIONS]\n"
            "The user has requested an essay. Generate a high-quality, structured, long-form essay of approximately 1200-1300 words. "
            "You MUST build this essay using the facts provided in the Transcript Context. "
            "The essay MUST include:\n"
            "1. An attention-grabbing strong hook at the start.\n"
            "2. Clear headings and sub-headings (e.g. ##, ###).\n"
            "3. Detailed bullet points expanding on core themes.\n"
            "4. Strategic bold formatting on key terms and takeaways.\n"
            "5. A distinct 'Final Takeaway' section at the end.\n"
            "Ensure you expand and elaborate in-depth on the context to reach the 1200-1300 word limit."
        )

    # 5. Fetch chat history for session context (limited to last 6 messages to keep context window clean)
    history_messages = db.query(Message).filter(Message.session_id == session_id).order_by(Message.created_at.asc()).all()
    # Format messages for LLM API
    llm_history = []
    # Skip the very last message we just saved since we want to structure it cleanly,
    # or include history up to the last message
    for h_msg in history_messages[:-1]:
        llm_history.append({"role": h_msg.role, "content": h_msg.content})
    # Add current user message
    llm_history.append({"role": "user", "content": payload.content})

    # 6. Generate Response
    try:
        ai_response_text = llm.generate_chat(llm_history, system_prompt=system_prompt)
    except LLMProviderError as lpe:
        # Delete user message if generation failed so conversation doesn't get out of sync
        db.delete(user_msg)
        db.commit()
        raise HTTPException(status_code=503, detail=str(lpe))
    except Exception as e:
        db.delete(user_msg)
        db.commit()
        raise HTTPException(status_code=500, detail=f"Inference error: {str(e)}")

    # 7. Detect and extract HTML or Markdown Artifacts
    art_type, art_content = extract_artifact(ai_response_text)

    # 8. Save AI response message to database
    ai_msg = Message(
        session_id=session_id,
        role="assistant",
        content=ai_response_text,
        artifact_type=art_type,
        artifact_content=art_content
    )
    db.add(ai_msg)
    db.commit()
    db.refresh(ai_msg)

    return ai_msg
