import { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { ChatWindow } from './components/ChatWindow';
import { ArtifactViewer } from './components/ArtifactViewer';
import { ChatSession, Message, ProviderStatus } from './types';
import { RefreshCw, ServerCrash } from 'lucide-react';

export default function App() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  
  // App UI states
  const [isLoading, setIsLoading] = useState(false);
  const [isSeeding, setIsSeeding] = useState(false);
  const [apiError, setApiError] = useState<string | null>(null);
  
  // Provider configurations
  const [provider, setProvider] = useState<string>(() => {
    return localStorage.getItem('llm_provider') || 'openai';
  });
  const [providerStatuses, setProviderStatuses] = useState<ProviderStatus[]>([]);

  // Split Screen Artifact viewer state
  const [activeArtifact, setActiveArtifact] = useState<{
    type: 'html' | 'markdown';
    content: string;
    title: string;
  } | null>(null);

  // Fetch all sessions on mount
  const fetchSessions = async () => {
    try {
      setApiError(null);
      const res = await fetch('/api/sessions');
      if (!res.ok) throw new Error(`HTTP ${res.status} error fetching sessions`);
      const data = await res.json();
      setSessions(data);
      
      // Auto select the first session if nothing is selected yet
      if (data.length > 0 && !activeSessionId) {
        const lastSessionId = localStorage.getItem('active_session_id');
        const found = data.find((s: ChatSession) => s.id === lastSessionId);
        if (found) {
          handleSelectSession(found.id);
        } else {
          handleSelectSession(data[0].id);
        }
      }
    } catch (err: any) {
      console.error(err);
      setApiError("Cannot connect to local backend API service. Please verify that FastAPI is running on port 8000.");
    }
  };

  // Fetch provider health statuses
  const checkProviderHealth = async () => {
    try {
      const res = await fetch('/api/health');
      if (res.ok) {
        const data = await res.json();
        setProviderStatuses(data);
      }
    } catch (err) {
      console.error("Health check failed:", err);
    }
  };

  useEffect(() => {
    fetchSessions();
    checkProviderHealth();
    // Run health check every 10 seconds to keep connection state alive
    const interval = setInterval(checkProviderHealth, 10000);
    return () => clearInterval(interval);
  }, []);

  // Update localStorage when provider changes
  const handleToggleProvider = (newProvider: string) => {
    setProvider(newProvider);
    localStorage.setItem('llm_provider', newProvider);
  };

  // Load message history for a chosen session
  const handleSelectSession = async (sessionId: string) => {
    setActiveSessionId(sessionId);
    localStorage.setItem('active_session_id', sessionId);
    // Reset active artifact on session swap
    setActiveArtifact(null);
    
    try {
      const res = await fetch(`/api/sessions/${sessionId}`);
      if (!res.ok) throw new Error("Failed to load session details");
      const data = await res.json();
      setMessages(data.messages || []);
    } catch (err) {
      console.error(err);
      alert("Failed to load messages for session.");
    }
  };

  // Trigger creating a new chat session
  const handleNewSession = async () => {
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
      });
      if (!res.ok) throw new Error("Failed to create session");
      const newSession = await res.json();
      
      // Prepend to session list
      setSessions((prev) => [newSession, ...prev]);
      setActiveSessionId(newSession.id);
      localStorage.setItem('active_session_id', newSession.id);
      setMessages([]);
      setActiveArtifact(null);
    } catch (err) {
      console.error(err);
      alert("Error creating new chat session.");
    }
  };

  // Delete session
  const handleDeleteSession = async (sessionId: string) => {
    if (!confirm("Are you sure you want to delete this chat session?")) return;
    
    try {
      const res = await fetch(`/api/sessions/${sessionId}`, {
        method: 'DELETE',
      });
      if (!res.ok) throw new Error("Failed to delete session");
      
      const filtered = sessions.filter((s) => s.id !== sessionId);
      setSessions(filtered);
      
      if (activeSessionId === sessionId) {
        if (filtered.length > 0) {
          handleSelectSession(filtered[0].id);
        } else {
          setActiveSessionId(null);
          localStorage.removeItem('active_session_id');
          setMessages([]);
          setActiveArtifact(null);
        }
      }
    } catch (err) {
      console.error(err);
      alert("Error deleting chat session.");
    }
  };

  // Submit chat prompt to backend API
  const handleSendMessage = async (content: string) => {
    if (!activeSessionId) return;
    
    // 1. Instantly show user message in UI
    const tempUserMsg: Message = {
      id: Date.now(),
      session_id: activeSessionId,
      role: 'user',
      content,
      artifact_type: null,
      artifact_content: null,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    setIsLoading(true);

    try {
      const res = await fetch(`/api/sessions/${activeSessionId}/messages`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          content,
          provider,
        }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({ detail: `HTTP error ${res.status}` }));
        throw new Error(errData.detail || "Server failed to respond");
      }

      const aiResponse = await res.json();
      
      // 2. Append actual response returned from backend (overwriting temp loading states)
      setMessages((prev) => {
        // filter out potential mock IDs and append server-side confirmed messages
        const withoutTemp = prev.filter((m) => m.role === 'user');
        // Let's replace the last local user message with server response to match database exactly
        return [...withoutTemp, aiResponse];
      });

      // Update sessions list (e.g. titles could have changed from "New Chat" on first msg)
      fetchSessions();

      // If AI returned an artifact, open it immediately
      if (aiResponse.artifact_type && aiResponse.artifact_content) {
        setActiveArtifact({
          type: aiResponse.artifact_type,
          content: aiResponse.artifact_content,
          title: `Generated ${aiResponse.artifact_type.toUpperCase()}`,
        });
      }
    } catch (err: any) {
      console.error(err);
      // Remove the user message from the list or alert
      alert(`API Error: ${err.message}`);
      // Reload actual messages to match PostgreSQL state
      handleSelectSession(activeSessionId);
    } finally {
      setIsLoading(false);
      checkProviderHealth();
    }
  };

  // Trigger Knowledge Base Seeder
  const handleSeedTranscripts = async () => {
    setIsSeeding(true);
    try {
      const res = await fetch(`/api/seed?provider=${provider}`, {
        method: 'POST',
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({ detail: "Database seeding failed" }));
        throw new Error(errData.detail);
      }
      const data = await res.json();
      alert(`Successfully seeded knowledge base for ${provider.toUpperCase()}!\nIndexed ${data.chunks_seeded} chunks.`);
    } catch (err: any) {
      console.error(err);
      alert(`Seeding failed: ${err.message}`);
    } finally {
      setIsSeeding(false);
    }
  };

  // Render backend connection error UI screen
  if (apiError) {
    return (
      <div className="h-screen w-screen bg-slate-950 flex flex-col items-center justify-center p-6 text-center select-none">
        <ServerCrash className="w-16 h-16 text-red-500 mb-4 stroke-1 animate-pulse" />
        <h1 className="text-xl font-bold text-slate-100 mb-2">Backend Services Offline</h1>
        <p className="text-slate-400 text-sm max-w-md leading-relaxed mb-6">
          {apiError}
        </p>
        <button
          onClick={fetchSessions}
          className="flex items-center gap-2 py-2 px-5 bg-blue-600 hover:bg-blue-500 active:bg-blue-650 text-white font-medium rounded-lg shadow border border-blue-500 transition-all text-sm"
        >
          <RefreshCw className="w-4 h-4" />
          Retry Connection
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-screen w-screen bg-slate-950 overflow-hidden text-slate-100 select-none">
      {/* Sidebar navigation */}
      <Sidebar
        sessions={sessions}
        activeSessionId={activeSessionId}
        onSelectSession={handleSelectSession}
        onNewSession={handleNewSession}
        onDeleteSession={handleDeleteSession}
        onSeedTranscripts={handleSeedTranscripts}
        isSeeding={isSeeding}
        provider={provider}
        onToggleProvider={handleToggleProvider}
        providerStatuses={providerStatuses}
      />

      {/* Main chat layout */}
      <div className="flex-1 flex h-full overflow-hidden">
        {activeSessionId ? (
          <ChatWindow
            messages={messages}
            onSendMessage={handleSendMessage}
            isLoading={isLoading}
            onSelectArtifact={(type, content, title) => setActiveArtifact({ type, content, title })}
            activeArtifact={activeArtifact}
            provider={provider}
          />
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-500 bg-slate-950">
            <span className="text-4xl mb-4">🎙️</span>
            <p className="text-sm">Select an existing conversation or click 'New Chat' to begin.</p>
          </div>
        )}

        {/* Dynamic Slide Panel Artifact Viewer */}
        {activeArtifact && (
          <ArtifactViewer
            artifact={activeArtifact}
            onClose={() => setActiveArtifact(null)}
          />
        )}
      </div>
    </div>
  );
}
