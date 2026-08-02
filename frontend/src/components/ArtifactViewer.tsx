import React from 'react';
import { X, Code, Eye, Download } from 'lucide-react';
import ReactMarkdown from 'react-markdown';

interface ArtifactViewerProps {
  artifact: {
    type: 'html' | 'markdown';
    content: string;
    title: string;
  } | null;
  onClose: () => void;
}

export const ArtifactViewer: React.FC<ArtifactViewerProps> = ({ artifact, onClose }) => {
  const [viewMode, setViewMode] = React.useState<'preview' | 'code'>('preview');

  if (!artifact) return null;

  const handleDownload = () => {
    const extension = artifact.type === 'html' ? 'html' : 'md';
    const blob = new Blob([artifact.content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `artifact_${Date.now()}.${extension}`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="w-[500px] lg:w-[650px] bg-slate-900 border-l border-slate-800 flex flex-col h-full shrink-0">
      {/* Header */}
      <div className="h-14 border-b border-slate-800 flex items-center justify-between px-4 bg-slate-900/60">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-blue-900/50 text-blue-400 border border-blue-800/60 uppercase">
            {artifact.type}
          </span>
          <span className="text-sm font-semibold text-slate-200 truncate max-w-[200px]" title={artifact.title}>
            {artifact.title}
          </span>
        </div>

        {/* View mode toggle & download & close buttons */}
        <div className="flex items-center gap-2">
          <div className="flex bg-slate-850 rounded-lg p-0.5 border border-slate-855">
            <button
              onClick={() => setViewMode('preview')}
              className={`p-1.5 rounded text-xs font-medium flex items-center gap-1 transition-all ${
                viewMode === 'preview'
                  ? 'bg-slate-700 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="Preview Render"
            >
              <Eye className="w-3.5 h-3.5" />
              Preview
            </button>
            <button
              onClick={() => setViewMode('code')}
              className={`p-1.5 rounded text-xs font-medium flex items-center gap-1 transition-all ${
                viewMode === 'code'
                  ? 'bg-slate-700 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
              title="View Code"
            >
              <Code className="w-3.5 h-3.5" />
              Source
            </button>
          </div>

          <button
            onClick={handleDownload}
            className="p-2 hover:bg-slate-800 text-slate-400 hover:text-slate-200 rounded-lg border border-slate-800 transition-colors"
            title="Download file"
          >
            <Download className="w-3.5 h-3.5" />
          </button>

          <button
            onClick={onClose}
            className="p-2 hover:bg-slate-800 text-slate-400 hover:text-red-400 rounded-lg transition-colors"
            title="Close panel"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 p-4 overflow-hidden bg-slate-950">
        {viewMode === 'code' ? (
          <textarea
            readOnly
            value={artifact.content}
            className="w-full h-full bg-slate-900 border border-slate-800 text-slate-350 font-mono text-xs rounded-lg p-4 focus:outline-none resize-none select-text cursor-text"
          />
        ) : artifact.type === 'html' ? (
          <div className="w-full h-full bg-white rounded-lg overflow-hidden border border-slate-800">
            <iframe
              srcDoc={artifact.content}
              sandbox="allow-scripts"
              className="w-full h-full border-0"
              title={artifact.title}
            />
          </div>
        ) : (
          <div className="w-full h-full bg-slate-900 border border-slate-800 rounded-lg p-6 overflow-y-auto select-text cursor-text prose prose-invert max-w-none text-slate-200 prose-sm">
            <ReactMarkdown>{artifact.content}</ReactMarkdown>
          </div>
        )}
      </div>
    </div>
  );
};
