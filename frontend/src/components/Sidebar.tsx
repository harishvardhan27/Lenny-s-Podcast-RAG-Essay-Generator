import React from 'react';
import { Plus, MessageSquare, Trash2, Database, AlertCircle, Cpu, Cloud } from 'lucide-react';
import { ChatSession, ProviderStatus } from '../types';

interface SidebarProps {
  sessions: ChatSession[];
  activeSessionId: string | null;
  onSelectSession: (id: string) => void;
  onNewSession: () => void;
  onDeleteSession: (id: string) => void;
  onSeedTranscripts: () => void;
  isSeeding: boolean;
  provider: string;
  onToggleProvider: (provider: string) => void;
  providerStatuses: ProviderStatus[];
}

export const Sidebar: React.FC<SidebarProps> = ({
  sessions,
  activeSessionId,
  onSelectSession,
  onNewSession,
  onDeleteSession,
  onSeedTranscripts,
  isSeeding,
  provider,
  onToggleProvider,
  providerStatuses,
}) => {
  const activeStatus = providerStatuses.find(
    (s) => s.provider.toLowerCase() === provider.toLowerCase()
  );

  return (
    <div className="w-80 bg-slate-900 border-r border-slate-800 flex flex-col h-full">
      {/* App Branding */}
      <div className="p-4 border-b border-slate-800 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xl">🎙️</span>
          <span className="font-bold text-lg text-slate-100">Lenny RAG & Essay</span>
        </div>
      </div>

      {/* Provider Selector / Health Status */}
      <div className="p-4 border-b border-slate-800 bg-slate-900/50">
        <label className="text-xs font-semibold text-slate-400 uppercase tracking-wider block mb-2">
          LLM Engine
        </label>
        <div className="flex gap-2">
          <button
            onClick={() => onToggleProvider('openai')}
            className={`flex-1 py-2 px-3 rounded-lg border text-sm font-medium flex items-center justify-center gap-2 transition-all ${
              provider === 'openai'
                ? 'bg-blue-600 border-blue-500 text-white shadow-lg'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
            }`}
          >
            <Cloud className="w-4 h-4" />
            OpenAI
          </button>
          <button
            onClick={() => onToggleProvider('groq')}
            className={`flex-1 py-2 px-3 rounded-lg border text-sm font-medium flex items-center justify-center gap-2 transition-all ${
              provider === 'groq'
                ? 'bg-blue-600 border-blue-500 text-white shadow-lg'
                : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-750'
            }`}
          >
            <Cpu className="w-4 h-4" />
            Groq
          </button>
        </div>

        {/* Selected Provider Health check report */}
        {activeStatus && !activeStatus.available && (
          <div className="mt-3 bg-red-950/40 border border-red-800/60 rounded-lg p-2.5 flex items-start gap-2 text-xs text-red-300">
            <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">{provider.toUpperCase()} is unavailable</p>
              <p className="text-[10px] text-red-400/90 mt-0.5">
                {activeStatus.error_message || 'Please check environment settings or service status.'}
              </p>
            </div>
          </div>
        )}
        {activeStatus && activeStatus.available && (
          <div className="mt-2 text-[11px] text-green-400 flex items-center gap-1.5 justify-end">
            <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
            {provider.toUpperCase()} is Online
          </div>
        )}
      </div>

      {/* Action Button */}
      <div className="p-4">
        <button
          onClick={onNewSession}
          className="w-full py-2.5 px-4 bg-slate-800 hover:bg-slate-700 active:bg-slate-750 text-white font-medium rounded-lg flex items-center justify-center gap-2 border border-slate-700 transition-colors"
        >
          <Plus className="w-4 h-4" />
          New Chat
        </button>
      </div>

      {/* Chat Sessions list */}
      <div className="flex-1 overflow-y-auto px-2 space-y-1">
        {sessions.length === 0 ? (
          <div className="text-center text-slate-500 py-8 text-sm">
            No conversations yet
          </div>
        ) : (
          sessions.map((session) => (
            <div
              key={session.id}
              className={`group flex items-center justify-between p-3 rounded-lg text-sm transition-all cursor-pointer ${
                activeSessionId === session.id
                  ? 'bg-slate-850 text-white font-medium border-l-4 border-blue-500 pl-2'
                  : 'text-slate-400 hover:bg-slate-850/55 hover:text-slate-200'
              }`}
              onClick={() => onSelectSession(session.id)}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1">
                <MessageSquare className="w-4 h-4 shrink-0 text-slate-500" />
                <span className="truncate">{session.title}</span>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDeleteSession(session.id);
                }}
                className="opacity-0 group-hover:opacity-100 p-1 hover:bg-slate-700 hover:text-red-400 rounded transition-all text-slate-400"
                title="Delete Session"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          ))
        )}
      </div>

      {/* Transcripts Knowledge Base Seeder Section */}
      <div className="p-4 border-t border-slate-800 bg-slate-900/60">
        <button
          onClick={onSeedTranscripts}
          disabled={isSeeding}
          className={`w-full py-2 px-4 rounded-lg flex items-center justify-center gap-2 text-xs font-semibold tracking-wider uppercase border transition-all ${
            isSeeding
              ? 'bg-slate-850 border-slate-800 text-slate-500 cursor-not-allowed'
              : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-750'
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          {isSeeding ? 'Indexing KB...' : `Seed KB (${provider.toUpperCase()})`}
        </button>
        <p className="text-[10px] text-slate-500 mt-2 text-center leading-normal">
          Indices Lenny's podcast transcript segments for semantic lookup.
        </p>
      </div>
    </div>
  );
};
