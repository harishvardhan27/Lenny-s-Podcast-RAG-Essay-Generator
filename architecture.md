# System Architecture

This document maps out the system architecture, component integrations, and data flow of the application.

## 1. System Components

The project is structured with a distinct Frontend and Backend separation:

```mermaid
graph TD
    subgraph Frontend [React Frontend Client]
        A[Vite / TypeScript] --> B[Sidebar / Config]
        A --> C[Chat Window]
        A --> D[Artifact Viewer]
      end

    subgraph Backend [FastAPI Backend Service]
        E[FastAPI Router] --> F[LLM Provider Selector]
        E --> G[RAG Service]
        E --> H[PostgreSQL Session Store]
      end

    subgraph External [Storage & API Services]
        F --> I[OpenAI Cloud API]
        F --> J[Groq Cloud API]
        G --> K[ChromaDB Local Vector DB]
        H --> L[PostgreSQL Instance]
      end

    C -- HTTP POST /api/sessions/id/messages --> E
    B -- Health Checks & Sessions CRUD --> E
```

---

## 2. Ingestion & Seeding Pipeline (RAG)
When a user clicks "Seed KB" or invokes `/api/seed`, the following pipeline runs:

1. **Scan Documents**: Scan `.txt` files in `backend/data/transcripts/`.
2. **Chunk Text**: Slice documents into 800-character chunks with a 150-character sliding overlap.
3. **Generate Embeddings**: Send each text chunk to the selected provider's embedding service:
   - OpenAI: `text-embedding-3-small` (1536 dimensions)
   - Groq: Local sentence-transformers model (e.g. `all-MiniLM-L6-v2`, 384 dimensions)
4. **Persist Chunks**: Insert text strings, metadata, IDs, and embeddings into the corresponding ChromaDB vector collection (`lenny_transcripts_openai` or `lenny_transcripts_groq`).

---

## 3. Runtime Chat & Search Flow

```
User Prompt
    │
    ▼
FastAPI API Router (POST /api/sessions/{id}/messages)
    │
    ├─► Save User Message to PostgreSQL
    │
    ├─► Generate Query Embedding (OpenAI or Groq)
    │
    ├─► Retrieve relevant chunks from ChromaDB Collection
    │
    ├─► Perform checks (Is Ship30for30 requested?)
    │
    ├─► Build System Prompt (RAG Context + Essay Rules)
    │
    ├─► Request Chat Completion (OpenAI gpt-4o-mini OR Groq chat)
    │
    ├─► Parse LLM output for HTML/Markdown code blocks (Artifacts)
    │
    ├─► Save AI message and Extracted Artifact to PostgreSQL
    │
    ▼
Frontend response (React renders response, triggers Artifact view side panel)
```
