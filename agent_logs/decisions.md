# Architecture & Engineering Decisions

This document summarizes the core technical decisions made during the design of the Lenny's Podcast RAG and Essay Generator.

## 1. Vector Search: ChromaDB vs pgvector
- **Decision**: Use ChromaDB as an in-process persistent library, while using PostgreSQL for chats/messages history.
- **Rationale**: Installing the `pgvector` extension on local Windows PostgreSQL instances is complex, frequently requiring manual build tools (like MSVC) and copying DLLs. ChromaDB runs entirely inside Python, persists data to a local folder, and has built-in support for multiple similarity functions, avoiding runtime compilation bugs for the user.

## 2. Separate Vector Collections per Provider
- **Decision**: Create separate collections: `lenny_transcripts_openai` and `lenny_transcripts_ollama`.
- **Rationale**: OpenAI's `text-embedding-3-small` generates 1536-dimensional vectors, while Ollama's `nomic-embed-text` generates 768-dimensional vectors. Mixing these in a single collection causes dimension mismatch crashes. Using separate collections allows the user to switch back and forth between providers seamlessly.

## 3. Direct Ollama API Queries via HTTP
- **Decision**: Query the local Ollama API directly using python's `requests` library instead of installing the official `ollama` python package.
- **Rationale**: Minimizes dependencies and ensures that differences in SDK versions do not crash the server. Ollama's REST API is very stable and simple.

## 4. UI Side Panel Split Screen
- **Decision**: Render generated artifacts (HTML page, Markdown sheets) in a dedicated slide-out side panel on the right side.
- **Rationale**: Keeps the primary chat interface clutter-free. If a user asks for a stopwatch HTML page, they can continue chatting on the left while clicking "View" to preview the running app inside the sandboxed iframe on the right.
