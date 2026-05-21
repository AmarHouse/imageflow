import React, { useState } from 'react';
import { useImageStore } from '../store/ImageStoreContext';
import { ImageGrid } from './ImageGrid';
import { CompressionPanel } from './CompressionPanel';
import { StatsPanel } from './StatsPanel';
import { PreviewModal } from './PreviewModal';
import { Image, PanelRightClose, PanelRightOpen } from 'lucide-react';

export const SquooshWorkspace: React.FC = () => {
  const { images, activePreviewId } = useImageStore();
  const [showPanel, setShowPanel] = useState(true);

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-300 font-sans flex flex-col">
      {/* Top Nav - estilo Photoshop */}
      <header className="border-b border-zinc-800/50 px-4 py-2 flex items-center justify-between bg-zinc-900/80 backdrop-blur-md sticky top-0 z-40">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 bg-zinc-700 rounded flex items-center justify-center">
            <Image className="w-3.5 h-3.5 text-zinc-200" />
          </div>
          <span className="text-xs font-semibold text-zinc-200 tracking-tight">ImageFlow</span>
          <span className="text-[10px] text-zinc-600 ml-2">• {images.length} arquivos</span>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left main content area */}
        <main className="flex-1 overflow-y-auto">
          <div className="p-4 space-y-4 max-w-7xl mx-auto">
            <StatsPanel />
            <ImageGrid />
          </div>
        </main>

        {/* Toggle panel button */}
        <button
          onClick={() => setShowPanel(!showPanel)}
          className="fixed right-4 top-12 z-30 p-1.5 rounded bg-zinc-800 border border-zinc-700 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700 transition-all cursor-pointer"
        >
          {showPanel ? <PanelRightClose className="w-3.5 h-3.5" /> : <PanelRightOpen className="w-3.5 h-3.5" />}
        </button>

        {/* Right panel */}
        {showPanel && (
          <aside className="w-[300px] min-w-[300px] border-l border-zinc-800/50 overflow-y-auto bg-zinc-900/30">
            <CompressionPanel />
          </aside>
        )}
      </div>

      {/* Preview Modal */}
      {activePreviewId && <PreviewModal />}
    </div>
  );
};