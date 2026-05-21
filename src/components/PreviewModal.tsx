import React, { useState, useRef, useEffect } from 'react';
import { useImageStore } from '../store/ImageStoreContext';
import { X, Download, ZoomIn, ZoomOut, RotateCcw } from 'lucide-react';
import { getOutputFilename } from '../utils/imageProcess';

export const PreviewModal: React.FC = () => {
  const { activePreviewId, setActivePreviewId, images } = useImageStore();
  const [sliderPosition, setSliderPosition] = useState(50);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingSlider = useRef(false);

  const imageItem = images.find((img) => img.id === activePreviewId);

  useEffect(() => {
    if (activePreviewId) {
      setSliderPosition(50);
      setZoom(1);
      setPan({ x: 0, y: 0 });
    }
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

  const handleWheel = (e: React.WheelEvent) => {
    e.preventDefault();
    const delta = e.deltaY > 0 ? -0.15 : 0.15;
    setZoom(prev => {
      const newZoom = Math.max(1, Math.min(10, prev + delta));
      return newZoom;
    });
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + ['B', 'KB', 'MB'][i];
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/90">
      <div className="relative w-full max-w-6xl h-[90vh] bg-zinc-950 rounded-xl border border-zinc-800 flex flex-col overflow-hidden shadow-2xl">
        {/* Header */}
        <div className="px-4 py-2.5 border-b border-zinc-800/50 flex items-center justify-between bg-zinc-900/50">
          <div>
            <h3 className="text-sm font-medium text-zinc-200">{imageItem.name}</h3>
            <p className="text-[10px] text-zinc-500">{imageItem.originalWidth} × {imageItem.originalHeight}px</p>
          </div>
          <div className="flex items-center gap-2">
            {/* Zoom controls */}
            <div className="flex items-center gap-1 px-2 py-1 rounded bg-zinc-800 border border-zinc-700">
              <button
                onClick={() => setZoom(prev => Math.max(1, prev - 0.25))}
                className="p-0.5 rounded hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[10px] text-zinc-400 font-mono w-12 text-center">
                {Math.round(zoom * 100)}%
              </span>
              <button
                onClick={() => setZoom(prev => Math.min(10, prev + 0.25))}
                className="p-0.5 rounded hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => { setZoom(1); setPan({ x: 0, y: 0 }); }}
                className="p-0.5 rounded hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer ml-1"
              >
                <RotateCcw className="w-3 h-3" />
              </button>
            </div>
            <button
              onClick={() => setActivePreviewId(null)}
              className="p-1.5 rounded hover:bg-zinc-700 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Comparison area */}
        <div
          ref={containerRef}
          className="flex-1 relative overflow-hidden select-none bg-zinc-950"
          onWheel={handleWheel}
        >
          {/* Labels */}
          <div className="absolute top-3 left-3 z-20 px-2.5 py-1 rounded bg-black/70 border border-zinc-700/50 text-[10px] text-zinc-400">
            Original ({formatBytes(imageItem.originalSize)})
          </div>
          <div className="absolute top-3 right-3 z-20 px-2.5 py-1 rounded bg-black/70 border border-zinc-700/50 text-[10px] text-zinc-300">
            Otimizado ({formatBytes(imageItem.result.size)})
          </div>

          {/* Zoom indicator */}
          {zoom > 1 && (
            <div className="absolute bottom-3 left-3 z-20 px-2 py-1 rounded bg-black/70 text-[9px] text-zinc-500">
              {Math.round(zoom * 100)}% • Scroll para ampliar/reduzir
            </div>
          )}
          
          {/* Hint for zoom */}
          {zoom === 1 && (
            <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-20 px-3 py-1 rounded-full bg-black/70 text-[9px] text-zinc-500 opacity-0 hover:opacity-100 transition-opacity">
              Scroll para ampliar
            </div>
          )}

          {/* Image container with zoom */}
          <div
            style={{
              transform: `scale(${zoom})`,
              transformOrigin: 'center center',
              width: '100%',
              height: '100%',
              position: 'relative',
              transition: 'transform 0.1s ease',
            }}
          >
            {/* Original */}
            <img
              src={imageItem.originalUrl}
              alt="Original"
              className="absolute inset-0 w-full h-full object-contain"
              draggable={false}
            />

            {/* Optimized clipped */}
            <img
              src={imageItem.result.url}
              alt="Otimizado"
              className="absolute inset-0 w-full h-full object-contain z-10"
              draggable={false}
              style={{ clipPath: `inset(0 0 0 ${sliderPosition}%)` }}
            />
          </div>

          {/* Slider */}
          <div
            onMouseDown={onSliderMouseDown}
            className="absolute inset-y-0 w-px bg-white/80 z-20 cursor-ew-resize flex items-center justify-center shadow-lg"
            style={{ left: `${sliderPosition}%` }}
          >
            <div className="w-9 h-9 rounded-full bg-zinc-900/90 border-2 border-white shadow-xl flex items-center justify-center text-white text-sm font-bold pointer-events-none">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7l-4 4m0 0l4 4m-4-4h16" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7l4 4m0 0l-4 4m4-4H4" />
              </svg>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 border-t border-zinc-800/50 flex items-center justify-between bg-zinc-900/30">
          <div className="flex items-center gap-4 text-[10px]">
            <div>
              <span className="text-zinc-500">Original:</span>
              <span className="text-zinc-300 ml-1 font-medium">{formatBytes(imageItem.originalSize)}</span>
            </div>
            <span className="text-zinc-700">|</span>
            <div>
              <span className="text-zinc-500">Otimizado:</span>
              <span className="text-zinc-300 ml-1 font-medium">{formatBytes(imageItem.result.size)}</span>
            </div>
            <span className="text-zinc-700">|</span>
            <div>
              <span className="text-zinc-500">Economia:</span>
              <span className="text-emerald-400 ml-1 font-medium">-{imageItem.result.reduction.toFixed(1)}%</span>
            </div>
            <span className="text-zinc-700">|</span>
            <div>
              <span className="text-zinc-500">Formato:</span>
              <span className="text-zinc-300 ml-1 font-medium">{imageItem.result.format.toUpperCase()}</span>
            </div>
          </div>

          <a
            href={imageItem.result.url}
            download={getOutputFilename(imageItem.name, imageItem.settings.customName, imageItem.result.format)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded bg-zinc-300 hover:bg-white text-zinc-900 text-[10px] font-medium transition-all cursor-pointer"
          >
            <Download className="w-3 h-3" />
            Download
          </a>
        </div>
      </div>
    </div>
  );
};