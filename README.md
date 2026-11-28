# Lenny's Podcast RAG & Essay Generator

A lightweight, local-friendly RAG (Retrieval-Augmented Generation) application to chat with Lenny's Podcast transcripts, generate long-form Ship30for30 style essays, and preview generated HTML/Markdown artifacts in real-time.

## Project Structure
```
├── backend/
│   ├── app/
│   │   ├── config.py         # Configuration settings & Dotenv loading
│   │   ├── database.py       # SQLAlchemy engine & DB sessions
│   │   ├── llm.py            # LLM provider wrappers (OpenAI & Groq)
│   │   ├── main.py           # FastAPI routes & App entry point
│   │   ├── models.py         # SQLAlchemy tables (chat_sessions, messages)
│   │   ├── rag.py            # Knowledge Base (ChromaDB + Chunking)
│   │   ├── schemas.py        # Pydantic validation schemas
│   │   └── seed.py           # Ingestion script for transcripts
│   ├── data/
│   │   └── transcripts/      # Lenny podcast episodes text files
│   └── requirements.txt      # Python dependencies
├── frontend/
│   ├── src/
│   │   ├── components/       
│   │   │   ├── ArtifactViewer.tsx  # Side panel viewer (sandboxed iframe & React Markdown)
│   │   │   ├── ChatWindow.tsx      # Chat dialogue history
│   │   │   └── Sidebar.tsx         # Sessions history list & settings
│   │   ├── App.tsx           # Main React state glue
│   │   ├── index.css         # Main stylesheet with Tailwind directives
│   │   ├── main.tsx          # React render mount
│   │   └── types.ts          # TS interface models
│   ├── index.html            # Web Entrypoint
│   ├── package.json          # Node dependencies
│   ├── postcss.config.js     
│   ├── tailwind.config.js    # Tailwind configurations
│   ├── tsconfig.json         
│   └── vite.config.ts        # Vite Server with API Proxy configuration
└── agent_logs/               # Development logs (prompts, decisions, mistakes)
```

## Database Schema (PostgreSQL)
We store conversation histories in PostgreSQL. We use ChromaDB for local vector embeddings.

### 1. `chat_sessions` Table
- `id` (VARCHAR(36), PK): UUID of the chat session.
- `title` (VARCHAR(255)): Human readable chat title (auto-generated from first message words).
- `created_at` (TIMESTAMP): Time of session initialization.

### 2. `messages` Table
- `id` (INTEGER, PK, Autoincrement): Message ID.
- `session_id` (VARCHAR(36), FK to `chat_sessions.id`, CASCADE): Linked chat thread.
- `role` (VARCHAR(50)): Role (`user` or `assistant`).
- `content` (TEXT): Core text payload.
- `artifact_type` (VARCHAR(50), Nullable): If response contains code (`html` or `markdown`).
- `artifact_content` (TEXT, Nullable): Extracted raw code/markdown source.
- `created_at` (TIMESTAMP): Time message was sent.

---

## API Endpoints

### 1. Sessions & Messages
- `GET /api/sessions` - List all chat sessions.
- `POST /api/sessions` - Initialize a new session.
- `GET /api/sessions/{session_id}` - Retrieve detail of a session with message history list.
- `DELETE /api/sessions/{session_id}` - Delete a session.
- `POST /api/sessions/{session_id}/messages` - Send a message. Handles transcript search lookup, query answering constraint, Ship30for30 layout checks, artifact extraction, and database persistence.

### 2. Utilities
- `GET /api/health` - Check health/online status of OpenAI and Groq.
- `POST /api/seed?provider={openai|groq}` - Trigger ingestion of data transcripts into vector collection.

---

## Environment Variables
Create a `.env` file in the root or inside the `backend/` directory:
```env
DATABASE_URL=sqlite:///./sql_app.db
OPENAI_API_KEY=your_openai_api_key_here
GROQ_API_KEY=your_groq_api_key_here
GROQ_CHAT_MODEL=llama-3.1-8b-instant
```

---

## Getting Started

### 1. Prerequisites
- **Python 3.10+**
- **Node.js 18+**
- **SQLite** (default, no configuration required) or **PostgreSQL**

### 2. Backend Setup
1. Open a terminal and navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create a python virtual environment and activate it:
   ```bash
   python -m venv venv
   # On Windows (PowerShell):
   .\venv\Scripts\Activate.ps1
   # On Linux/macOS:
   source venv/bin/activate
   ```
   *(Note: If the required Python dependencies are already installed globally, you can skip virtual environment creation/activation entirely.)*
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Start the FastAPI development server:
   ```bash
    uvicorn app.main:app --reload --port 8000
    ```
5. Seed the vector database transcripts:
   Before queries can retrieve semantic podcast context, you must chunk and embed the transcripts. In the same terminal (or with the virtual environment active), run:
   ```bash
   python -m app.seed --provider groq
   ```
   *(Alternatively, you can click the "Seed KB" button in the frontend sidebar once both frontend and backend are running.)*

### 3. Frontend Setup
1. Open another terminal and navigate to the frontend directory:
   ```bash
   cd frontend
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Start the Vite React development server:
   ```bash
   npm run dev
   ```
4. Open your browser and navigate to `http://localhost:5173`.

---

## 📄 License

Released under the [MIT License](LICENSE).
