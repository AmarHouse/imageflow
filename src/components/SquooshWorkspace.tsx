import React, { useState, useRef, useEffect, MouseEvent } from 'react';
import { useImageStore } from '../store/ImageStoreContext';
import { getOutputFilename } from '../utils/imageProcess';
import { 
  X, ZoomIn, ZoomOut, Maximize, Trash2, Sparkles, 
  Layers, ChevronDown, ChevronUp, Sliders, Cpu, ArrowLeft, Download, Plus, RefreshCw, FolderOpen, AlertCircle
} from 'lucide-react';
import { JSZipLoader } from './ZipExporter';

export const SquooshWorkspace: React.FC = () => {
  const { 
    images, 
    activePreviewId, 
    setActivePreviewId, 
    removeImage, 
    updateImageSettings, 
    optimizeImage, 
    optimizeAll, 
    clearAll, 
    isProcessingAll,
    addImages,
    applySettingsToAll
  } = useImageStore();

  const [sliderPosition, setSliderPosition] = useState(50); // 0 to 100
  const [zoomLevel, setZoomLevel] = useState(1); // 1x to 6x
  const [panState, setPanState] = useState({ x: 0, y: 0 });
  const [isPanning, setIsPanning] = useState(false);
  const [isResizeExpanded, setIsResizeExpanded] = useState(false);
  const [hasAppliedToAll, setHasAppliedToAll] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const isDraggingSlider = useRef(false);
  const panStartRef = useRef({ x: 0, y: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Focus the first image if none is focused
  useEffect(() => {
    if (images.length > 0 && (!activePreviewId || !images.some(img => img.id === activePreviewId))) {
      setActivePreviewId(images[0].id);
    }
  }, [images, activePreviewId, setActivePreviewId]);

  const focusedImage = images.find(img => img.id === activePreviewId);

  // Reset feedback label when focused image or its settings change
  useEffect(() => {
    setHasAppliedToAll(false);
  }, [focusedImage?.id, focusedImage?.settings]);

  // Debounced auto-optimize: when focused image settings change, auto-optimize
  useEffect(() => {
    if (!focusedImage) return;
    if (focusedImage.status === 'pending') {
      const timer = setTimeout(() => {
        optimizeImage(focusedImage.id);
      }, 350); // debounce to avoid heavy server hammering during slide drags
      return () => clearTimeout(timer);
    }
  }, [focusedImage?.id, focusedImage?.settings, focusedImage?.status, optimizeImage]);

  if (images.length === 0) return null;

  // Handle slider movement inside comparison stage
  const handleSliderMove = (clientX: number) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const relativeX = clientX - rect.left;
    const position = Math.max(0, Math.min(100, (relativeX / rect.width) * 100));
    setSliderPosition(position);
  };

  const onSliderMouseDown = (e: React.MouseEvent) => {
    e.stopPropagation();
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

  const resetZoom = () => {
    setZoomLevel(1);
    setPanState({ x: 0, y: 0 });
  };

  const handlePanStart = (e: MouseEvent) => {
    if (zoomLevel === 1) return; // Only pan when zoomed
    setIsPanning(true);
    panStartRef.current = { x: e.clientX - panState.x, y: e.clientY - panState.y };
  };

  const handlePanMove = (e: MouseEvent) => {
    if (!isPanning) return;
    const deltaX = e.clientX - panStartRef.current.x;
    const deltaY = e.clientY - panStartRef.current.y;
    setPanState({ x: deltaX, y: deltaY });
  };

  const handlePanEnd = () => {
    setIsPanning(false);
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + ['B', 'KB', 'MB'][i];
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      addImages(e.target.files);
    }
  };

  return (
    <div className="flex-1 flex flex-col lg:flex-row h-screen overflow-hidden bg-[#0a0a0c] text-zinc-100">
      
      {/* 1. LEFT SIDEBAR: BATCH WORKSPACE LIST & BULK TOOLS */}
      <aside className="w-full lg:w-[290px] border-b lg:border-b-0 lg:border-r border-zinc-900 bg-zinc-950/40 backdrop-blur-xl shrink-0 flex flex-col h-[280px] lg:h-full">
        {/* Header containing name block & quick info */}
        <div className="p-4 border-b border-zinc-900 flex items-center justify-between">
          <div>
            <h2 className="text-xs font-black uppercase tracking-wider text-white">
              Batch Workspace
            </h2>
            <span className="text-[9px] text-zinc-500 font-mono">
              {images.length} Image{images.length !== 1 && 's'} Loaded
            </span>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => fileInputRef.current?.click()}
              className="p-1 px-2 rounded-lg bg-indigo-600/10 hover:bg-indigo-600/20 text-indigo-400 border border-indigo-500/20 transition-all active:scale-95 cursor-pointer flex items-center gap-1"
              title="Add more files to batch"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="text-[10px] font-sans font-bold">Add</span>
            </button>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              multiple
              accept="image/*"
              onChange={handleFileChange}
            />
          </div>
        </div>

        {/* Dynamic Filmstrip / Queue item rows */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2 select-none">
          {images.map((img) => {
            const isFocused = img.id === activePreviewId;
            const reduction = img.result ? img.result.reduction : 0;
            const isDone = img.status === 'done';
            
            return (
              <div
                key={img.id}
                onClick={() => setActivePreviewId(img.id)}
                className={`relative group flex items-center gap-2.5 p-2 rounded-xl transition-all cursor-pointer ${
                  isFocused 
                    ? 'bg-indigo-600/10 border border-indigo-505/30' 
                    : 'bg-zinc-900/10 hover:bg-zinc-900/40 border border-transparent'
                }`}
              >
                {/* Image bounding-box preview thumbnail */}
                <div className="w-10 h-10 rounded-lg overflow-hidden bg-zinc-950 border border-zinc-850 shrink-0 relative">
                  <img
                    src={img.originalUrl}
                    alt={img.name}
                    className="w-full h-full object-cover"
                    referrerPolicy="no-referrer"
                  />
                  {img.status === 'processing' && (
                    <div className="absolute inset-0 bg-black/60 flex items-center justify-center">
                      <div className="w-4 h-4 border-2 border-indigo-400 border-t-transparent rounded-full animate-spin" />
                    </div>
                  )}
                </div>

                {/* Details layout */}
                <div className="flex-1 min-w-0 pr-6">
                  <p className="text-[10px] font-medium text-zinc-200 truncate leading-snug">
                    {img.name}
                  </p>
                  <div className="flex items-center gap-1.5 mt-0.5 text-[9px] font-mono">
                    <span className="text-zinc-500 block">
                      {formatBytes(img.originalSize)}
                    </span>
                    {isDone && img.result && (
                      <>
                        <span className="text-zinc-755 font-black">→</span>
                        <span className="text-emerald-400 font-bold block">
                          {formatBytes(img.result.size)}
                        </span>
                        <span className="text-emerald-500 font-bold ml-1">
                          -{reduction.toFixed(0)}%
                        </span>
                      </>
                    )}
                    {img.status === 'failed' && (
                      <span className="text-red-400 font-bold">Failed</span>
                    )}
                    {img.status === 'pending' && (
                      <span className="text-amber-400 font-medium">Pending...</span>
                    )}
                  </div>
                </div>

                {/* Hover Delete Button inside card */}
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    removeImage(img.id);
                  }}
                  className="absolute right-2 top-3 p-1 rounded-lg hover:bg-red-950 hover:text-red-400 text-zinc-650 opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                  title="Remove image from queue"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>

        {/* Bottom batch management tools */}
        <div className="p-4 border-t border-zinc-900 bg-zinc-950/80 space-y-2">
          {images.some((img) => img.status !== 'done') && (
            <button
              onClick={optimizeAll}
              disabled={isProcessingAll}
              className="w-full flex items-center justify-center gap-1.5 px-4 py-2 bg-indigo-650 hover:bg-indigo-550 text-white font-sans font-bold text-xs rounded-xl active:scale-95 transition-all cursor-pointer disabled:opacity-40"
            >
              {isProcessingAll ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Processing Batch...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Compress All Queue</span>
                </>
              )}
            </button>
          )}

          <div className="flex gap-2">
            <button
               onClick={clearAll}
               className="flex-1 px-3 py-2 bg-zinc-900/60 hover:bg-red-950/30 text-zinc-400 hover:text-red-400 border border-zinc-800 hover:border-red-950/50 rounded-xl font-sans font-semibold text-[10px] uppercase tracking-wide text-center cursor-pointer transition-all active:scale-95"
            >
              Clear Queue
            </button>
            <JSZipLoader className="flex-1" />
          </div>

          <div className="text-center pt-2.5">
            <a 
              href="https://resende.com.br/lp/pedroluz/" 
              target="_blank" 
              rel="noopener noreferrer" 
              className="text-[9px] text-zinc-600 hover:text-indigo-400 transition-colors font-mono underline decoration-indigo-500/10"
            >
              Desenvolvido por Pedro Luz
            </a>
          </div>
        </div>
      </aside>

      {/* 2. CENTER STAGE: IMAGE OPTIMIZATION SLIDER COMPARER */}
      <main className="flex-1 relative overflow-hidden flex flex-col justify-between">
        
        {/* Full-size Stage comparative slider area */}
        <div
          ref={containerRef}
          onMouseMove={handlePanMove}
          onMouseDown={handlePanStart}
          onMouseUp={handlePanEnd}
          onMouseLeave={handlePanEnd}
          onTouchMove={handleTouchMove}
          className="flex-1 relative overflow-hidden select-none bg-[radial-gradient(#1c1c24_1px,transparent_1px)] bg-[size:16px_16px] cursor-grab active:cursor-grabbing flex items-center justify-center p-4"
        >
          {focusedImage ? (
            <>
              {/* Actual Comparative Views */}
              <div 
                className="absolute inset-4 transition-transform duration-75 flex items-center justify-center overflow-hidden"
                style={{
                  transform: `scale(${zoomLevel}) translate(${panState.x}px, ${panState.y}px)`,
                }}
              >
                {/* Screen Left: ORIGINAL */}
                <img
                  src={focusedImage.originalUrl}
                  alt="original comparison view"
                  className="absolute max-w-full max-h-full object-contain pointer-events-none select-none"
                  referrerPolicy="no-referrer"
                />

                {/* Screen Right: OPTIMIZED */}
                {focusedImage.result ? (
                  <img
                    src={focusedImage.result.url}
                    alt="optimized comparison view"
                    className="absolute max-w-full max-h-full object-contain pointer-events-none select-none z-10"
                    style={{ clipPath: `inset(0px 0px 0px ${sliderPosition}%)` }}
                    referrerPolicy="no-referrer"
                  />
                ) : (
                  // Overlay blur as progress indicator while working
                  <div 
                    className="absolute max-w-full max-h-full aspect-square pointer-events-none select-none z-10 filter blur-sm opacity-40 bg-indigo-500/10 flex items-center justify-center"
                    style={{ clipPath: `inset(0px 0px 0px ${sliderPosition}%)` }}
                  >
                    <img
                      src={focusedImage.originalUrl}
                      alt="original blurry"
                      className="w-full h-full object-contain"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                )}

                {/* Transparent Slider Line Bar */}
                <div
                  onMouseDown={onSliderMouseDown}
                  className="absolute inset-y-0 w-1 bg-indigo-500 hover:bg-indigo-400 z-30 cursor-ew-resize flex items-center justify-center group"
                  style={{ left: `${sliderPosition}%` }}
                >
                  <div className="w-10 h-10 rounded-full bg-zinc-900/80 backdrop-blur-md border border-indigo-500/50 text-indigo-400 shadow-[0_0_25px_rgba(79,70,229,0.5)] flex items-center justify-center text-sm font-black transition-all group-hover:scale-110 select-none pointer-events-none">
                    ↔
                  </div>
                </div>
              </div>

              {/* Floating Bottom Center Zoom Control Deck */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-40 bg-zinc-950/80 backdrop-blur-md border border-zinc-800 p-1.5 rounded-2xl flex items-center gap-2 shadow-2xl">
                <button
                  onClick={handleZoomOut}
                  disabled={zoomLevel <= 1}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors cursor-pointer disabled:opacity-30"
                  title="Zoom Out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <button 
                  onClick={resetZoom}
                  className="text-[10px] font-mono text-zinc-350 hover:text-white font-bold px-2 py-0.5 rounded-md hover:bg-zinc-900 transition-colors cursor-pointer select-none"
                >
                  {Math.round(zoomLevel * 100)}%
                </button>
                <button
                  onClick={handleZoomIn}
                  disabled={zoomLevel >= 6}
                  className="p-1.5 rounded-lg text-zinc-400 hover:text-white hover:bg-zinc-900 transition-colors cursor-pointer disabled:opacity-30"
                  title="Zoom In"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* SQUOOSH BADGE: BOTTOM-LEFT ORIGINAL METADATA BOX */}
              <div className="absolute bottom-16 left-6 z-40 p-4 rounded-2xl bg-zinc-950/80 border border-zinc-900 backdrop-blur-md text-left text-xs min-w-[210px] shadow-xl">
                <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider">Original</span>
                <p className="text-zinc-205 font-bold mt-1 truncate max-w-[190px]">{focusedImage.name}</p>
                <p className="text-2xl font-black text-white mt-1.5 font-sans">
                  {formatBytes(focusedImage.originalSize)}
                </p>
                <p className="text-[10px] font-mono text-zinc-500 mt-1">
                  {focusedImage.originalWidth} × {focusedImage.originalHeight} px
                </p>
              </div>

              {/* SQUOOSH BADGE: BOTTOM-RIGHT COMPRESSED METADATA BOX */}
              {focusedImage.result ? (
                <div className="absolute bottom-16 right-6 z-40 p-4 rounded-2xl bg-indigo-950/40 border border-indigo-900/50 backdrop-blur-md text-right text-xs min-w-[210px] shadow-xl flex items-center justify-between">
                  <div>
                    <span className="text-[10px] uppercase font-bold text-indigo-400 tracking-wider block">
                      Optimized Output
                    </span>
                    <p className="text-zinc-150 font-bold mt-1 uppercase">
                      {focusedImage.result.format === 'avif' ? 'AVIF (High quality)' : 'WebP Lossless'}
                    </p>
                    <p className="text-2xl font-black text-indigo-300 mt-1.5 font-sans">
                      {formatBytes(focusedImage.result.size)}
                    </p>
                    <div className="flex justify-end items-center gap-1.5 mt-1 font-mono text-[10px]">
                      <span className="text-[10px] text-zinc-500">
                        {focusedImage.result.width} × {focusedImage.result.height} px
                      </span>
                      <span className="text-emerald-400 font-black">
                        -{focusedImage.result.reduction.toFixed(0)}%
                      </span>
                    </div>
                  </div>

                  {/* Circle Floating Download button */}
                  <a
                    href={focusedImage.result.url}
                    download={getOutputFilename(focusedImage.name, focusedImage.settings.customName, focusedImage.result.format)}
                    className="ml-4 w-12 h-12 bg-indigo-600 hover:bg-indigo-505 rounded-full flex items-center justify-center text-white transition-all active:scale-90 shadow-lg shadow-indigo-600/30 cursor-pointer"
                    title="Download active optimized file"
                  >
                    <Download className="w-5 h-5" />
                  </a>
                </div>
              ) : (
                <div className="absolute bottom-16 right-6 z-40 p-4 rounded-2xl bg-zinc-950/80 border border-zinc-900 backdrop-blur-md text-right text-xs min-w-[210px] shadow-xl">
                  <span className="text-[10px] uppercase font-bold text-zinc-500 tracking-wider block">Optimized Output</span>
                  <div className="flex items-center justify-end gap-2 mt-4">
                    <div className="w-4 h-4 border-2 border-indigo-550 border-t-transparent rounded-full animate-spin" />
                    <span className="text-xs font-mono text-indigo-400 font-bold">Compressing...</span>
                  </div>
                </div>
              )}
            </>
          ) : (
            <div className="text-center space-y-2">
              <AlertCircle className="w-8 h-8 text-zinc-700 mx-auto" />
              <p className="text-xs font-mono text-zinc-500">Select an image to inspect details</p>
            </div>
          )}
        </div>
      </main>

      {/* 3. FLOATING RIGHT BOARD: EDIT & COMPRESS PARAMS DECK */}
      {focusedImage && (
        <aside className="w-full lg:w-[310px] border-t lg:border-t-0 lg:border-l border-zinc-900 bg-zinc-950/60 backdrop-blur-2xl shrink-0 p-5 overflow-y-auto space-y-6 flex flex-col justify-between select-none">
          
          <div className="space-y-6">
            
            {/* 1. Header label */}
            <div className="flex items-center gap-2 pb-3 border-b border-zinc-900">
              <Sliders className="w-4 h-4 text-indigo-400" />
              <span className="text-xs font-bold text-zinc-100 uppercase tracking-widest font-sans">
                Parameters
              </span>
            </div>

            {/* 2. Resize Collapsible toggler block */}
            <div className="border border-zinc-900 bg-zinc-950/40 rounded-xl overflow-hidden shadow-sm">
              <button
                onClick={() => setIsResizeExpanded(!isResizeExpanded)}
                className="w-full px-4 py-3 bg-zinc-900/10 hover:bg-zinc-900/30 flex items-center justify-between text-xs text-zinc-300 font-sans font-bold transition-all border-b border-zinc-900"
              >
                <span className="flex items-center gap-1.5">
                  <Maximize className="w-3.5 h-3.5 text-zinc-500" />
                  Resize Canvas Size
                </span>
                {isResizeExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              </button>

              {isResizeExpanded && (
                <div className="p-4 space-y-4 animate-fadeIn">
                  
                  {/* Aspect info */}
                  <div className="flex items-center justify-between text-[10px] font-mono text-zinc-500">
                    <span>Aspect ratio: {focusedImage.aspectRatioString}</span>
                    <span>Orig: {focusedImage.originalWidth}px width</span>
                  </div>

                  {/* Max Width Preset layout list */}
                  <div className="space-y-1.5">
                    <span className="text-[9px] uppercase tracking-wider text-zinc-550 font-bold block">
                      Target width presets:
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {[640, 1080, 1920].map((pw) => (
                        <button
                          key={pw}
                          onClick={() => {
                            updateImageSettings(focusedImage.id, { targetWidth: pw });
                          }}
                          className={`py-1.5 rounded-lg text-[10px] font-mono transition-all cursor-pointer ${
                            focusedImage.settings.targetWidth === pw
                              ? 'bg-indigo-650 text-white font-bold'
                              : 'bg-zinc-900 hover:bg-zinc-850 text-zinc-400'
                          }`}
                        >
                          {pw}px
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Manual input */}
                  <div className="space-y-1.5">
                    <span className="text-[9px] uppercase tracking-wider text-zinc-550 font-bold block">
                      Manual target width:
                    </span>
                    <div className="flex items-center gap-2">
                      <input
                        type="number"
                        min={64}
                        max={8000}
                        value={focusedImage.settings.targetWidth || ''}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 0;
                          updateImageSettings(focusedImage.id, { targetWidth: val });
                        }}
                        className="flex-1 px-3 py-1.5 rounded-lg bg-zinc-900 border border-zinc-850 text-xs text-zinc-100 font-mono focus:outline-none focus:border-indigo-500/50"
                      />
                      <span className="text-[10px] text-zinc-550 font-mono">px</span>
                    </div>
                  </div>

                  {/* Fit settings */}
                  <div className="space-y-1.5">
                    <span className="text-[9px] uppercase tracking-wider text-zinc-550 font-bold block">
                      Fitted mode:
                    </span>
                    <div className="grid grid-cols-3 gap-1.5">
                      {['inside', 'cover', 'contain'].map((fm) => (
                        <button
                          key={fm}
                          onClick={() => updateImageSettings(focusedImage.id, { fit: fm as any })}
                          className={`py-1 rounded-lg text-[9px] font-sans font-bold capitalize transition-all cursor-pointer ${
                            focusedImage.settings.fit === fm
                              ? 'bg-indigo-650 text-white shadow-inner'
                              : 'bg-zinc-900 text-zinc-400'
                          }`}
                        >
                          {fm}
                        </button>
                      ))}
                    </div>
                  </div>

                </div>
              )}
            </div>

            {/* 3. Output Compressor settings (Squoosh-like dropdown & slider) */}
            <div className="space-y-4">
              <div className="space-y-2">
                <label className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold block">
                  Compress format
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {(['avif', 'webp'] as const).map((fmt) => {
                    const isActive = focusedImage.settings.format === fmt;
                    return (
                      <button
                        key={fmt}
                        onClick={() => updateImageSettings(focusedImage.id, { format: fmt })}
                        className={`py-2.5 text-xs font-bold font-mono rounded-xl transition-all cursor-pointer text-center ${
                          isActive
                            ? 'bg-indigo-600 border border-indigo-500 text-white shadow-lg'
                            : 'bg-zinc-900/60 border border-zinc-850 text-zinc-500 hover:text-zinc-300'
                        }`}
                      >
                        {fmt.toUpperCase()}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quality slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between font-mono text-[10px] font-bold text-zinc-500 uppercase tracking-widest">
                  <span>Quality</span>
                  <span className="text-zinc-200">{focusedImage.settings.quality}%</span>
                </div>
                <input
                  type="range"
                  min={5}
                  max={100}
                  value={focusedImage.settings.quality}
                  onChange={(e) => updateImageSettings(focusedImage.id, { quality: parseInt(e.target.value) })}
                  className="w-full h-1 bg-zinc-900 border border-zinc-850 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                />
              </div>

            </div>

            {/* 4. Filter parameters overlays */}
            <div className="space-y-3 pt-5 border-t border-zinc-900">
              <label className="flex items-center justify-between text-xs text-zinc-350 cursor-pointer hover:text-white select-none">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                  Perceptual Quality Optim
                </span>
                <input
                  type="checkbox"
                  checked={focusedImage.settings.adaptiveCompression}
                  onChange={(e) => updateImageSettings(focusedImage.id, { adaptiveCompression: e.target.checked })}
                  className="w-4 h-4 rounded border-zinc-800 bg-zinc-900 text-indigo-600 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-zinc-350 cursor-pointer hover:text-white select-none">
                <span>Enable pixel sharpener</span>
                <input
                  type="checkbox"
                  checked={focusedImage.settings.sharpen}
                  onChange={(e) => updateImageSettings(focusedImage.id, { sharpen: e.target.checked })}
                  className="w-4 h-4 rounded border-zinc-800 bg-zinc-900 text-indigo-600 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                />
              </label>

              <label className="flex items-center justify-between text-xs text-zinc-350 cursor-pointer hover:text-white select-none">
                <span>Strip file metadata headers</span>
                <input
                  type="checkbox"
                  checked={focusedImage.settings.removeMetadata}
                  onChange={(e) => updateImageSettings(focusedImage.id, { removeMetadata: e.target.checked })}
                  className="w-4 h-4 rounded border-zinc-800 bg-zinc-900 text-indigo-600 focus:ring-0 focus:ring-offset-0 cursor-pointer"
                />
              </label>
            </div>

            {/* Custom Suffix rename file inline settings */}
            <div className="space-y-2 pt-4 border-t border-zinc-900">
              <label className="text-[9px] uppercase tracking-wider text-zinc-550 font-bold block">
                Result suffix / custom rename:
              </label>
              <input
                type="text"
                value={focusedImage.settings.customName || ''}
                onChange={(e) => updateImageSettings(focusedImage.id, { customName: e.target.value })}
                placeholder="Custom metadata name"
                className="w-full px-3 py-2 bg-zinc-900/60 border border-zinc-850 rounded-xl text-xs text-zinc-200 font-mono focus:outline-none focus:border-indigo-500/50"
              />
            </div>

            {/* Foto Signature Overlay Control */}
            <div className="space-y-3 pt-5 border-t border-zinc-900">
              <div className="flex items-center justify-between text-xs text-zinc-350 select-none">
                <span className="flex items-center gap-1.5 font-bold uppercase tracking-wider text-[9px] text-zinc-500">
                  Assinatura / Marca d'água
                </span>
              </div>
              
              <div className="space-y-2">
                <input
                  type="text"
                  value={focusedImage.settings.watermarkText || ''}
                  onChange={(e) => updateImageSettings(focusedImage.id, { watermarkText: e.target.value })}
                  placeholder="Ex: Foto por Pedro Luz"
                  className="w-full px-3 py-2 bg-zinc-900/60 border border-zinc-850 rounded-xl text-xs text-zinc-200 focus:outline-none focus:border-indigo-500/50"
                />
              </div>

              {focusedImage.settings.watermarkText && (
                <div className="space-y-3.5 p-3.5 bg-zinc-900/30 rounded-2xl border border-zinc-900 animate-fadeIn">
                  
                  {/* Fonte */}
                  <div className="space-y-1">
                    <span className="text-[9px] uppercase tracking-wider text-zinc-550 font-bold block">
                      Fonte da Letra
                    </span>
                    <div className="grid grid-cols-2 gap-1.5">
                      {[
                        { label: 'Arial (Sans)', value: 'Arial, sans-serif' },
                        { label: 'Times (Serif)', value: 'Times New Roman, serif' },
                        { label: 'Courier (Mono)', value: 'Courier New, monospace' },
                        { label: 'Georgia (Serif)', value: 'Georgia, serif' }
                      ].map((fontItem) => (
                        <button
                          key={fontItem.value}
                          onClick={() => updateImageSettings(focusedImage.id, { watermarkFont: fontItem.value })}
                          className={`py-1 rounded text-[10px] transition-all cursor-pointer ${
                            (focusedImage.settings.watermarkFont || 'Arial, sans-serif') === fontItem.value
                              ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-505/30 font-bold'
                              : 'bg-zinc-900/40 text-zinc-400 hover:text-zinc-250 border border-transparent'
                          }`}
                        >
                          {fontItem.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Tamanho da Letra */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between font-mono text-[9px] font-bold text-zinc-500 uppercase tracking-widest">
                      <span>Tamanho</span>
                      <span className="text-zinc-300">{focusedImage.settings.watermarkSize || 24}px</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="range"
                        min={10}
                        max={120}
                        value={focusedImage.settings.watermarkSize || 24}
                        onChange={(e) => updateImageSettings(focusedImage.id, { watermarkSize: parseInt(e.target.value) })}
                        className="w-full h-1 bg-zinc-900 border border-zinc-850 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                      />
                    </div>
                  </div>

                  {/* Opacidade */}
                  <div className="space-y-1">
                    <div className="flex items-center justify-between font-mono text-[9px] font-bold text-zinc-500 uppercase tracking-widest">
                      <span>Opacidade</span>
                      <span className="text-zinc-300">{Math.round((focusedImage.settings.watermarkOpacity || 0.85) * 100)}%</span>
                    </div>
                    <input
                      type="range"
                      min={10}
                      max={100}
                      value={Math.round((focusedImage.settings.watermarkOpacity || 0.85) * 100)}
                      onChange={(e) => updateImageSettings(focusedImage.id, { watermarkOpacity: parseFloat((parseInt(e.target.value)/100).toFixed(2)) })}
                      className="w-full h-1 bg-zinc-900 border border-zinc-850 rounded-lg appearance-none cursor-pointer accent-indigo-500"
                    />
                  </div>

                  {/* Cores rápidas */}
                  <div className="space-y-1.5">
                    <span className="text-[9px] uppercase tracking-wider text-zinc-550 font-bold block">
                      Cor da Letra
                    </span>
                    <div className="grid grid-cols-4 gap-1">
                      {[
                        { color: '#ffffff', label: 'Branco' },
                        { color: '#cccccc', label: 'Cinza' },
                        { color: '#fcd34d', label: 'Ouro' },
                        { color: '#000000', label: 'Preto' }
                      ].map((col) => (
                        <button
                          key={col.color}
                          onClick={() => updateImageSettings(focusedImage.id, { watermarkColor: col.color })}
                          className={`py-1 rounded text-[9.5px] font-medium border transition-all cursor-pointer ${
                            (focusedImage.settings.watermarkColor || '#ffffff') === col.color
                              ? 'bg-zinc-850 text-white border-zinc-700'
                              : 'bg-zinc-900/20 text-zinc-400 border-transparent hover:bg-zinc-900/55'
                          }`}
                        >
                          <span className="inline-block w-2.5 h-2.5 rounded-full mr-1 align-middle" style={{ backgroundColor: col.color }} />
                          {col.label}
                        </button>
                      ))}
                    </div>
                  </div>

                </div>
              )}
            </div>

            {/* Apply Active Settings to All Images */}
            {images.length > 1 && (
              <div className="space-y-2 pt-4 border-t border-zinc-900">
                <span className="text-[9px] uppercase tracking-wider text-indigo-400 font-bold block">
                  Batch Operations
                </span>
                <button
                  onClick={() => {
                    applySettingsToAll(focusedImage.id);
                    setHasAppliedToAll(true);
                  }}
                  className="w-full flex items-center justify-center gap-1.5 px-3.5 py-2.5 bg-indigo-600/15 hover:bg-indigo-650 border border-indigo-505/30 hover:border-indigo-500 text-indigo-300 hover:text-white font-sans font-bold text-xs rounded-xl transition-all active:scale-95 cursor-pointer"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Aplicar esta config a todas</span>
                </button>
                {hasAppliedToAll ? (
                  <p className="text-[10px] text-emerald-400 font-medium text-center animate-pulse pt-1">
                    ✓ Configuração copiada para as {images.length} imagens!
                  </p>
                ) : (
                  <p className="text-[9px] text-zinc-500 leading-tight pt-1">
                    Copia o formato ({focusedImage.settings.format.toUpperCase()}), qualidade ({focusedImage.settings.quality}%) e demais opções para todas as outras fotos da fila.
                  </p>
                )}
              </div>
            )}

          </div>

          {/* Device diagnostics block */}
          <div className="pt-4 mt-auto border-t border-zinc-910">
            <div className="p-3 bg-zinc-950 rounded-xl border border-zinc-910 text-[10px] text-zinc-550 font-mono flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-indigo-400 animate-pulse" />
                <span>Sharp Accelerated API</span>
              </div>
              <span className="px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-400 font-bold">ACTIVE</span>
            </div>
          </div>

        </aside>
      )}

    </div>
  );
};
