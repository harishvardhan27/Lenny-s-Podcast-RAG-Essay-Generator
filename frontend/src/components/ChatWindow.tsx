import React, { useState, useRef, useEffect } from 'react';
import { Send, Cpu, Cloud, FileCode, FileText, Loader } from 'lucide-react';
import { Message } from '../types';
import ReactMarkdown from 'react-markdown';

interface ChatWindowProps {
  messages: Message[];
  onSendMessage: (content: string) => void;
  isLoading: boolean;
  onSelectArtifact: (type: 'html' | 'markdown', content: string, title: string) => void;
  activeArtifact: { type: 'html' | 'markdown'; content: string; title: string } | null;
  provider: string;
}

export const ChatWindow: React.FC<ChatWindowProps> = ({
  messages,
  onSendMessage,
  isLoading,
  onSelectArtifact,
  activeArtifact,
  provider,
}) => {
  const [input, setInput] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!input.trim() || isLoading) return;
    onSendMessage(input.trim());
    setInput('');
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-slate-950">
      {/* Top Bar info */}
      <div className="h-14 border-b border-slate-800 flex items-center justify-between px-6 bg-slate-900/40">
        <div>
          <span className="font-semibold text-slate-100 text-sm">Lenny Knowledge Agent</span>
          <span className="text-xs text-slate-500 ml-2">({provider.toUpperCase()} Mode)</span>
        </div>
      </div>

      {/* Messages list */}
      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center max-w-lg mx-auto">
            <span className="text-4xl mb-4">🎙️</span>
            <h2 className="text-xl font-bold text-slate-200 mb-2">Lenny Podcast Assistant</h2>
            <p className="text-slate-400 text-sm leading-relaxed mb-4">
              Ask questions about Lenny's podcast transcript context (growth, strategy, hiring, etc.).
              Or request a 1200-1300 word essay or HTML/Markdown artifact.
            </p>
            <div className="grid grid-cols-2 gap-3 w-full max-w-md text-left mt-2">
              <button
                onClick={() => setInput("What are Shreyas Doshi's key parts for writing a great PRD?")}
                className="p-3 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-850 hover:border-slate-700 text-xs text-slate-300 transition-all text-left"
              >
                "What are Shreyas Doshi's key parts for writing a great PRD?"
              </button>
              <button
                onClick={() => setInput("Write a Ship30for30 essay detailing why product activation metrics matter.")}
                className="p-3 bg-slate-900 border border-slate-800 rounded-lg hover:bg-slate-850 hover:border-slate-700 text-xs text-slate-300 transition-all text-left"
              >
                "Write a Ship30for30 essay detailing why product activation metrics matter."
              </button>
            </div>
          </div>
        ) : (
          messages.map((message) => {
            const isUser = message.role === 'user';
            return (
              <div
                key={message.id}
                className={`flex gap-4 max-w-3xl ${isUser ? 'ml-auto flex-row-reverse' : 'mr-auto'}`}
              >
                {/* Avatar Icon */}
                <div
                  className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 border text-xs ${
                    isUser
                      ? 'bg-slate-700 border-slate-600 text-slate-100'
                      : 'bg-blue-900/60 border-blue-800 text-blue-300'
                  }`}
                >
                  {isUser ? 'ME' : provider === 'openai' ? <Cloud className="w-4 h-4" /> : <Cpu className="w-4 h-4" />}
                </div>

                {/* Message bubble content */}
                <div className="space-y-2">
                  <div
                    className={`rounded-2xl p-4 text-sm leading-relaxed ${
                      isUser
                        ? 'bg-blue-600 text-white'
                        : 'bg-slate-900 border border-slate-800 text-slate-200'
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap">{message.content}</p>
                    ) : (
                      <div className="prose prose-invert max-w-none text-slate-200 prose-sm">
                        <ReactMarkdown>{message.content}</ReactMarkdown>
                      </div>
                    )}
                  </div>

                  {/* Artifact attachment indicator */}
                  {!isUser && message.artifact_type && message.artifact_content && (
                    <div className="bg-slate-900 border border-slate-800 rounded-xl p-3 flex items-center justify-between gap-4 max-w-sm">
                      <div className="flex items-center gap-3">
                        <div className="p-2 rounded bg-slate-800 text-blue-400">
                          {message.artifact_type === 'html' ? (
                            <FileCode className="w-5 h-5" />
                          ) : (
                            <FileText className="w-5 h-5" />
                          )}
                        </div>
                        <div>
                          <p className="text-xs font-semibold text-slate-300">
                            Generated {message.artifact_type?.toUpperCase()} Artifact
                          </p>
                          <p className="text-[10px] text-slate-500 truncate max-w-[180px]">
                            {message.artifact_type === 'html' ? 'Interactive Web Preview' : 'Markdown Document'}
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() =>
                          onSelectArtifact(
                            message.artifact_type as 'html' | 'markdown',
                            message.artifact_content || '',
                            `Generated ${message.artifact_type?.toUpperCase()}`
                          )
                        }
                        className={`text-xs py-1.5 px-3 rounded-lg border font-medium transition-all ${
                          activeArtifact?.content === message.artifact_content
                            ? 'bg-blue-600 border-blue-500 text-white'
                            : 'bg-slate-800 border-slate-700 text-slate-300 hover:bg-slate-700'
                        }`}
                      >
                        View
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {/* Loading Bubble */}
        {isLoading && (
          <div className="flex gap-4 max-w-3xl mr-auto">
            <div className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 border bg-blue-900/60 border-blue-800 text-blue-300">
              <Loader className="w-4 h-4 animate-spin" />
            </div>
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-sm text-slate-400 flex items-center gap-2">
              <span>Thinking and searching transcripts...</span>
            </div>
          </div>
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Input container */}
      <div className="p-4 border-t border-slate-800 bg-slate-900/20">
        <form onSubmit={handleSubmit} className="flex gap-2 max-w-3xl mx-auto">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={isLoading ? "Thinking..." : "Ask Lenny..."}
            disabled={isLoading}
            className="flex-1 bg-slate-900 border border-slate-800 rounded-lg py-2.5 px-4 text-sm text-slate-200 placeholder-slate-500 focus:outline-none focus:border-blue-500 disabled:opacity-55"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="p-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-lg disabled:bg-slate-850 disabled:text-slate-650 disabled:border-slate-800 disabled:cursor-not-allowed border border-blue-500 transition-colors"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
};
