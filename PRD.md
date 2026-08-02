# Product Requirement Document (PRD)

## 1. Executive Summary
The goal of this project is to build a lightweight, self-contained RAG (Retrieval-Augmented Generation) chat interface. It acts as an assistant to answer questions strictly based on Lenny's Podcast transcripts. It also provides specialized features: generating structured long-form essays matching the "Ship30for30" criteria, and visualizing HTML/Markdown code blocks in a sandboxed side-by-side view.

## 2. Core Functional Requirements

### Requirement 1: Session Management
- Users must be able to click a "New Chat" button to start a fresh thread.
- Thread history (sessions and messages) must persist in a relational database (PostgreSQL).
- Selecting an older session from the list must retrieve its chronological history.
- Context window management: The model should receive recent history to maintain conversational flow.

### Requirement 2: LLM Configuration & Availability
- Users must be able to toggle between a cloud model running on Groq (using the Groq API) and a cloud-based model (OpenAI).
- System must fetch health status of both engines. If the selected provider is offline, the interface must present a clear warning error and prevent queries until the service is active or switched.

### Requirement 3: Knowledge Base & Semantic Search
- The backend must chunk and index podcast transcripts.
- Search queries must run vector similarity searches to retrieve context.
- An answering constraint is mandatory: the system must only answer using the retrieved context. If the query cannot be answered by transcripts, the agent must reply: `"I cannot find the answer to this question in the Lenny podcast transcripts."`

### Requirement 4: Ship30for30 Essay Skill
- System must automatically detect when a prompt is requesting an essay.
- Prompt injection must guide the model to output a long-form essay (~1200-1300 words).
- Required sections: strong hook, markdown headers, bold keywords, bullet points, and a concluding "Final Takeaway".

### Requirement 5: Artifact Preview Panel
- Detect if the generated response contains HTML or Markdown documents.
- Provide a split-screen viewer to preview:
  - **HTML**: Rendered inside a sandboxed `<iframe>` to prevent scripts from executing in the parent application context.
  - **Markdown**: Formatted using a React Markdown renderer.
- Provide a way to view raw source code or download the file.

---

## 3. Non-Functional Requirements
- **Simplicity**: No complex orchestration frameworks (like LangChain or LlamaIndex) to keep debugging simple.
- **Portability**: Persist database tables automatically on startup to avoid migration overheads.
- **Robustness**: If vector search fails or is empty, the LLM chat loop must degrade gracefully instead of crashing.

---

## 4. Out of Scope (For Future Iterations)
- Streaming responses (chunk-by-chunk typing effect).
- Multi-user authentication and database isolation.
- Analytics, prompt logs inside PostgreSQL, or performance metrics.
- CI/CD or Docker Compose scripts.
