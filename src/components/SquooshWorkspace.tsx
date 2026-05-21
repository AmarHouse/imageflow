import React, { useState } from 'react';
import { useImageStore } from '../store/ImageStoreContext';
import { ImageCard } from './ImageCard';
import { ImageGrid } from './ImageGrid';
import { CompressionPanel } from './CompressionPanel';
import { StatsPanel } from './StatsPanel';
import { PreviewModal } from './PreviewModal';
import { ArrowLeft, ArrowRight } from 'lucide-react';

export const SquooshWorkspace: React.FC = () => {
  const { images, activePreviewId } = useImageStore();
  const [showPanel, setShowPanel] = useState(true);

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-150 selection:bg-indigo-500/20 selection:text-indigo-400 font-sans flex flex-col">
      {/* Top Nav Bar */}
      <header className="border-b border-zinc-900 bg-zinc-950/20 backdrop-blur-md sticky top-0 z-40 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-indigo-600 rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(79,70,229,0.4)]">
            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
            </svg>
          </div>
          <div>
            <h1 className="text-sm font-black tracking-tight text-white uppercase font-sans">ImageFlow</h1>
            <span className="text-[9px] font-mono font-bold text-indigo-400 uppercase tracking-widest block leading-none">Squoosh Browser Engine</span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-[10px] font-mono text-zinc-500">{images.length} file(s) loaded</span>
        </div>
      </header>

      {/* Main Content: Side-by-side layout */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left main content area */}
        <main className="flex-1 overflow-y-auto p-6 space-y-6">
          <StatsPanel />
          <ImageGrid />
        </main>

        {/* Toggle panel button */}
        {showPanel && (
          <button
            onClick={() => setShowPanel(false)}
            className="fixed right-[340px] top-1/2 -translate-y-1/2 z-30 p-2 rounded-l-xl bg-zinc-950/80 border border-zinc-800 border-r-0 text-zinc-400 hover:text-zinc-200 transition-all cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
          </button>
        )}

        {!showPanel && (
          <button
            onClick={() => setShowPanel(true)}
            className="fixed right-4 top-1/2 -translate-y-1/2 z-30 p-2 rounded-xl bg-zinc-950/80 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-all cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>
        )}

        {/* Right Compression Panel */}
        {showPanel && (
          <aside className="w-[340px] min-w-[340px] border-l border-zinc-800/50 overflow-y-auto p-4 bg-zinc-950/10">
            <CompressionPanel />
          </aside>
        )}
      </div>

      {/* Preview Modal */}
      {activePreviewId && <PreviewModal />}
    </div>
  );
};