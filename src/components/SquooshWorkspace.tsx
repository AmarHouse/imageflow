import React, { useState } from 'react';
import { useImageStore } from '../store/ImageStoreContext';
import { ImageGrid } from './ImageGrid';
import { CompressionPanel } from './CompressionPanel';
import { StatsPanel } from './StatsPanel';
import { PreviewModal } from './PreviewModal';
import { Image, PanelRightClose, PanelRightOpen, Upload } from 'lucide-react';

export const SquooshWorkspace: React.FC = () => {
  const { images, activePreviewId } = useImageStore();
  const [showPanel, setShowPanel] = useState(true);

  return (
    <div className="min-h-screen bg-[#09090b] text-zinc-100 font-sans flex flex-col">
      {/* Top Nav - clean, minimal */}
      <header className="border-b border-zinc-800/30 px-6 py-3 flex items-center justify-between bg-zinc-950/50 backdrop-blur-md sticky top-0 z-40">
        <div className="flex items-center gap-2.5">
          <div className="w-8 h-8 bg-indigo-600/90 rounded-lg flex items-center justify-center">
            <Image className="w-4 h-4 text-white" />
          </div>
          <span className="text-sm font-semibold text-zinc-100 tracking-tight">ImageFlow</span>
          <span className="text-[11px] text-zinc-600 font-mono ml-2">• {images.length} arquivos</span>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left main content area */}
        <main className="flex-1 overflow-y-auto">
          <div className="p-6 space-y-6 max-w-6xl mx-auto">
            <StatsPanel />
            <ImageGrid />
          </div>
        </main>

        {/* Toggle panel button */}
        <button
          onClick={() => setShowPanel(!showPanel)}
          className="fixed right-4 top-20 z-30 p-2 rounded-lg bg-zinc-900/80 border border-zinc-800/50 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-800/80 transition-all cursor-pointer"
        >
          {showPanel ? <PanelRightClose className="w-4 h-4" /> : <PanelRightOpen className="w-4 h-4" />}
        </button>

        {/* Right panel */}
        {showPanel && (
          <aside className="w-[340px] min-w-[340px] border-l border-zinc-800/30 overflow-y-auto bg-zinc-950/30">
            <CompressionPanel />
          </aside>
        )}
      </div>

      {/* Preview Modal */}
      {activePreviewId && <PreviewModal />}
    </div>
  );
};