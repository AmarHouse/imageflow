import React, { useState, useRef, useEffect, MouseEvent } from 'react';
import { useImageStore } from '../store/ImageStoreContext';
import { X, Sparkles, ZoomIn, ZoomOut, Percent } from 'lucide-react';
import { getOutputFilename } from '../utils/imageProcess';

export const PreviewModal: React.FC = () => {
  const { activePreviewId, setActivePreviewId, images } = useImageStore();
  const [sliderPosition, setSliderPosition] = useState(50); // 0 to 100 percentage
  const [zoomLevel, setZoomLevel] = useState(1); // 1x to 6x zoom
  const [panState, setPanState] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [magnifyPos, setMagnifyPos] = useState({ x: 0, y: 0, show: false });

  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingSlider = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0 });

  const imageItem = images.find((img) => img.id === activePreviewId);

  // Reset zoom and position when active preview opens
  useEffect(() => {
    if (activePreviewId) {
      setZoomLevel(1);
      setPanState({ x: 0, y: 0 });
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

  const onSliderMouseDown = () => {
    isDraggingSlider.current = true;
  };

  const handleGlobalMouseMove = (e: globalThis.MouseEvent) => {
    if (isDraggingSlider.current) {
      handleSliderMove(e.clientX);
    }
  };

  const handleGlobalMouseUp = () => {
    isDraggingSlider.current = false;
  };

  useEffect(() => {
    window.addEventListener('mousemove', handleGlobalMouseMove);
    window.addEventListener('mouseup', handleGlobalMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleGlobalMouseMove);
      window.removeEventListener('mouseup', handleGlobalMouseUp);
    };
  }, []);

  const handleTouchMove = (e: React.TouchEvent) => {
    if (e.touches && e.touches.length > 0) {
      handleSliderMove(e.touches[0].clientX);
    }
  };

  const handleZoomIn = () => setZoomLevel((z) => Math.min(6, z + 0.5));
  const handleZoomOut = () => {
    setZoomLevel((z) => {
      const nextZoom = Math.max(1, z - 0.5);
      if (nextZoom === 1) setPanState({ x: 0, y: 0 }); // Recenter
      return nextZoom;
    });
  };

  const handlePanStart = (e: MouseEvent) => {
    if (zoomLevel === 1) return; // Only pan when zoomed
    setIsPanning(true);
    panStartRef.current = { x: e.clientX - panState.x, y: e.clientY - panState.y };
  };

  const handlePanMove = (e: MouseEvent) => {
    if (!isPanning) {
      // If not panning, update magnifier hover coordinate
      if (containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;
        setMagnifyPos({ x, y, show: true });
      }
      return;
    }
    const deltaX = e.clientX - panStartRef.current.x;
    const deltaY = e.clientY - panStartRef.current.y;
    setPanState({ x: deltaX, y: deltaY });
  };

  const handlePanEnd = () => {
    setIsPanning(false);
  };

  const handleMagnifyLeave = () => {
    setMagnifyPos((prev) => ({ ...prev, show: false }));
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + ['B', 'KB', 'MB'][i];
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-zinc-950/90 backdrop-blur-md transition-opacity">
      <div className="relative w-full max-w-5xl h-[80vh] bg-zinc-950 rounded-3xl border border-zinc-800/60 flex flex-col overflow-hidden shadow-[0_20px_50px_rgba(79,70,229,0.3)]">
        
        {/* Header toolbar */}
        <div className="p-4 px-6 border-b border-zinc-800/50 flex items-center justify-between bg-zinc-950/20 backdrop-blur-xl">
          <div>
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-500 animate-pulse shadow-[0_0_10px_rgba(99,102,241,0.5)]" />
              <h3 className="text-sm font-sans font-bold text-zinc-150 flex items-center gap-1.5">
                Perceptual Splitting Inspector
              </h3>
            </div>
            <p className="text-[10px] font-mono text-zinc-500 truncate max-w-md mt-0.5">
              {imageItem.name} • {imageItem.settings.customName}
            </p>
          </div>

          <div className="flex items-center gap-4">
            {/* Interactive Zoom tools */}
            <div className="flex items-center gap-1 bg-zinc-900/60 border border-zinc-800 p-1 rounded-xl">
              <button
                onClick={handleZoomOut}
                className="p-1 px-2.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition-colors cursor-pointer"
                title="Zoom Out"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <span className="text-[10px] font-mono text-zinc-300 font-bold px-1 select-none">
                {zoomLevel.toFixed(1)}x
              </span>
              <button
                onClick={handleZoomIn}
                className="p-1 px-2.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-800/60 transition-colors cursor-pointer"
                title="Zoom In"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              onClick={() => setActivePreviewId(null)}
              className="p-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-800 text-zinc-400 hover:text-zinc-200 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Comparative Slider Stage Workspace */}
        <div
          ref={containerRef}
          onMouseMove={handlePanMove}
          onMouseDown={handlePanStart}
          onMouseUp={handlePanEnd}
          onMouseLeave={() => {
            handlePanEnd();
            handleMagnifyLeave();
          }}
          onTouchMove={handleTouchMove}
          className="flex-1 relative overflow-hidden select-none cursor-grab active:cursor-grabbing bg-zinc-950"
        >
          {/* Static Corner badges (outside zoom wrapper) */}
          <div className="absolute top-4 left-4 z-40 px-3 py-1.5 rounded-lg bg-zinc-950/80 backdrop-blur-md border border-zinc-900 text-[10px] font-mono text-zinc-400 tracking-wider shadow">
            ORIGINAL ({formatBytes(imageItem.originalSize)})
          </div>
          <div className="absolute top-4 right-4 z-40 px-3 py-1.5 rounded-lg bg-indigo-600 border border-indigo-500 text-white font-sans font-bold text-[10px] tracking-widest uppercase shadow shadow-indigo-500/20">
            OPTIMIZED ({formatBytes(imageItem.result.size)})
          </div>

          {/* Synchronized Zoom Matrix wrapper */}
          <div
            className="absolute inset-0 transition-transform duration-75"
            style={{
              transform: `scale(${zoomLevel}) translate(${panState.x}px, ${panState.y}px)`,
            }}
          >
            {/* Split Screen Area */}
            {/* Screen left: ORIGINAL */}
            <img
              src={imageItem.originalUrl}
              alt="original comparison view"
              className="absolute inset-0 w-full h-full object-contain pointer-events-none"
              referrerPolicy="no-referrer"
            />

            {/* Screen right: COMPRESSED */}
            <img
              src={imageItem.result.url}
              alt="optimized comparison view"
              className="absolute inset-0 w-full h-full object-contain pointer-events-none z-10"
              style={{ clipPath: `inset(0px 0px 0px ${sliderPosition}%)` }}
              referrerPolicy="no-referrer"
            />

            {/* Centered Comparer Bar Slider Line with transparent grip */}
            <div
              onMouseDown={onSliderMouseDown}
              className="absolute inset-y-0 w-1 bg-indigo-500 hover:bg-indigo-400 z-30 cursor-ew-resize flex items-center justify-center group"
              style={{ left: `${sliderPosition}%` }}
            >
              <div className="w-10 h-10 rounded-full bg-zinc-900/80 backdrop-blur-md border border-indigo-500/50 text-indigo-400 shadow-[0_0_20px_rgba(79,70,229,0.4)] flex items-center justify-center text-sm font-bold transition-all group-hover:scale-110 select-none pointer-events-none">
                ↔
              </div>
            </div>
          </div>

          {/* Interactive Magnifying Glass inspector */}
          {magnifyPos.show && zoomLevel === 1 && (
            <div
              className="absolute pointer-events-none w-36 h-36 rounded-full border-2 border-white shadow-2xl z-40 overflow-hidden bg-zinc-950"
              style={{
                left: magnifyPos.x - 72,
                top: magnifyPos.y - 72,
              }}
            >
              <div className="relative w-full h-full">
                {magnifyPos.x < (containerRef.current?.getBoundingClientRect().width || 0) * (sliderPosition / 100) ? (
                  <img
                    src={imageItem.originalUrl}
                    className="absolute max-w-none origin-top-left"
                    style={{
                      width: (containerRef.current?.getBoundingClientRect().width || 0) * 3.5,
                      height: (containerRef.current?.getBoundingClientRect().height || 0) * 3.5,
                      left: -magnifyPos.x * 3.5 + 72,
                      top: -magnifyPos.y * 3.5 + 72,
                    }}
                  />
                ) : (
                  <img
                    src={imageItem.result.url}
                    className="absolute max-w-none origin-top-left"
                    style={{
                      width: (containerRef.current?.getBoundingClientRect().width || 0) * 3.5,
                      height: (containerRef.current?.getBoundingClientRect().height || 0) * 3.5,
                      left: -magnifyPos.x * 3.5 + 72,
                      top: -magnifyPos.y * 3.5 + 72,
                    }}
                  />
                )}
                {/* Magnifier Reticle */}
                <div className="absolute inset-0 border border-white/20 flex items-center justify-center">
                  <div className="w-1.5 h-1.5 bg-red-500 rounded-full" />
                </div>
              </div>
            </div>
          )}

          {zoomLevel === 1 ? (
            <div className="absolute bottom-4 left-4 z-20 px-3 py-1.5 rounded-lg bg-zinc-950/80 border border-zinc-900/60 backdrop-blur-md text-[10px] font-sans text-zinc-400 flex items-center gap-1.5 shadow pointer-events-none">
              <div className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-ping" />
              Hover to magnifying-inspect fine-tuned pixels (3.5x Zoom)
            </div>
          ) : (
            <div className="absolute bottom-4 left-4 z-20 px-3 py-1.5 rounded-lg bg-zinc-950/80 border border-zinc-900/60 backdrop-blur-md text-[10px] font-sans text-zinc-400 flex items-center gap-1 shadow pointer-events-none">
              Drag layout block to Pan details
            </div>
          )}
        </div>

        {/* Lower Statistics Overviews banner */}
        <div className="p-4 px-6 border-t border-zinc-800/60 bg-zinc-950/80 flex flex-col md:flex-row md:items-center justify-between gap-4 font-mono text-xs">
          
          <div className="flex items-center gap-6">
            <div>
              <span className="text-zinc-550 block text-[10px] uppercase font-bold">Original:</span>
              <span className="text-zinc-300 font-bold">{formatBytes(imageItem.originalSize)}</span>
              <span className="text-[10px] text-zinc-500 block">
                {imageItem.originalWidth}×{imageItem.originalHeight} px
              </span>
            </div>

            <div className="text-zinc-800">|</div>

            <div>
              <span className="text-zinc-550 block text-[10px] uppercase font-bold">Optimized Output:</span>
              <span className="text-indigo-400 font-bold">{formatBytes(imageItem.result.size)}</span>
              <span className="text-[10px] text-zinc-500 block">
                {imageItem.result.width}×{imageItem.result.height} px ({imageItem.result.format.toUpperCase()})
              </span>
            </div>

            <div className="text-zinc-800">|</div>

            <div>
              <span className="text-zinc-550 block text-[10px] uppercase font-bold text-indigo-400">Total Savings:</span>
              <span className="text-emerald-400 font-bold text-sm">
                -{imageItem.result.reduction.toFixed(1)}%
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="text-[10px] text-zinc-500 hidden sm:flex items-center gap-1">
              <Percent className="w-3.5 h-3.5" />
              Mode: {imageItem.settings.adaptiveCompression ? 'Adaptive Perceptual Search' : 'Standard Web Encoder'}
            </span>
            <span className="px-2.5 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-bold">
              PASSED
            </span>
            <a
              href={imageItem.result.url}
              download={getOutputFilename(imageItem.name, imageItem.settings.customName, imageItem.result.format)}
              className="px-4 py-1.5 bg-indigo-600 hover:bg-indigo-500 border border-indigo-500 text-white font-sans font-bold text-xs rounded-xl transition-all cursor-pointer shadow-[0_0_15px_rgba(79,70,229,0.3)] active:scale-95 flex items-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
              </svg>
              Download
            </a>
          </div>

        </div>

      </div>
    </div>
  );
};
