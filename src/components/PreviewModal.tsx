import React, { useState, useRef, useEffect } from 'react';
import { useImageStore } from '../store/ImageStoreContext';
import { X, Download } from 'lucide-react';
import { getOutputFilename } from '../utils/imageProcess';

export const PreviewModal: React.FC = () => {
  const { activePreviewId, setActivePreviewId, images } = useImageStore();
  const [sliderPosition, setSliderPosition] = useState(50);
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingSlider = useRef(false);

  const imageItem = images.find((img) => img.id === activePreviewId);

  useEffect(() => {
    if (activePreviewId) setSliderPosition(50);
  }, [activePreviewId]);

  if (!imageItem || !imageItem.result) return null;

  const handleSliderMove = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const relativeX = clientX - rect.left;
    const position = Math.max(0, Math.min(100, (relativeX / rect.width) * 100));
    setSliderPosition(position);
  };

  const onSliderMouseDown = () => { isDraggingSlider.current = true; };

  useEffect(() => {
    const handleMouseMove = (e: globalThis.MouseEvent) => {
      if (isDraggingSlider.current) handleSliderMove(e.clientX);
    };
    const handleMouseUp = () => { isDraggingSlider.current = false; };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + ['B', 'KB', 'MB'][i];
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-zinc-950/90 backdrop-blur-sm">
      <div className="relative w-full max-w-5xl h-[85vh] bg-zinc-950 rounded-2xl border border-zinc-800/30 flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-5 py-3 border-b border-zinc-800/20 flex items-center justify-between">
          <div>
            <h3 className="text-sm font-semibold text-zinc-100">{imageItem.name}</h3>
            <p className="text-[10px] text-zinc-500">{imageItem.originalWidth} × {imageItem.originalHeight}</p>
          </div>
          <button
            onClick={() => setActivePreviewId(null)}
            className="p-1.5 rounded-lg hover:bg-zinc-800/50 text-zinc-500 hover:text-zinc-200 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Comparison area */}
        <div
          ref={containerRef}
          className="flex-1 relative overflow-hidden select-none bg-zinc-950"
        >
          {/* Labels */}
          <div className="absolute top-3 left-3 z-20 px-2.5 py-1 rounded-md bg-zinc-950/80 border border-zinc-800/50 text-[10px] text-zinc-400">
            Original ({formatBytes(imageItem.originalSize)})
          </div>
          <div className="absolute top-3 right-3 z-20 px-2.5 py-1 rounded-md bg-indigo-500/20 border border-indigo-500/20 text-[10px] text-indigo-400 font-medium">
            Otimizado ({formatBytes(imageItem.result.size)})
          </div>

          {/* Original */}
          <img
            src={imageItem.originalUrl}
            alt="Original"
            className="absolute inset-0 w-full h-full object-contain"
          />

          {/* Optimized with clip */}
          <img
            src={imageItem.result.url}
            alt="Otimizado"
            className="absolute inset-0 w-full h-full object-contain z-10"
            style={{ clipPath: `inset(0 0 0 ${sliderPosition}%)` }}
          />

          {/* Slider */}
          <div
            onMouseDown={onSliderMouseDown}
            className="absolute inset-y-0 w-0.5 bg-white z-20 cursor-ew-resize flex items-center justify-center"
            style={{ left: `${sliderPosition}%` }}
          >
            <div className="w-8 h-8 rounded-full bg-zinc-900/80 border-2 border-white shadow-xl flex items-center justify-center text-white text-xs font-bold pointer-events-none">
              ↔
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-zinc-800/20 flex items-center justify-between">
          <div className="flex items-center gap-4 text-[11px]">
            <div>
              <span className="text-zinc-500">Original:</span>
              <span className="text-zinc-300 ml-1 font-medium">{formatBytes(imageItem.originalSize)}</span>
            </div>
            <div className="text-zinc-700">|</div>
            <div>
              <span className="text-zinc-500">Otimizado:</span>
              <span className="text-indigo-400 ml-1 font-medium">{formatBytes(imageItem.result.size)}</span>
            </div>
            <div className="text-zinc-700">|</div>
            <div>
              <span className="text-zinc-500">Economia:</span>
              <span className="text-emerald-400 ml-1 font-medium">-{imageItem.result.reduction.toFixed(1)}%</span>
            </div>
          </div>

          <a
            href={imageItem.result.url}
            download={getOutputFilename(imageItem.name, imageItem.settings.customName, imageItem.result.format)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-medium transition-all cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            Download
          </a>
        </div>
      </div>
    </div>
  );
};