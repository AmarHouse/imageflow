import React, { useState } from 'react';
import { useImageStore } from '../store/ImageStoreContext';
import { PRESETS, PresetType, ImageFormat } from '../types';
import { Sliders, RefreshCw, Sparkles, HelpCircle, Layers, Cpu } from 'lucide-react';
import { JSZipLoader } from './ZipExporter';

export const CompressionPanel: React.FC = () => {
  const {
    images,
    globalSettings,
    selectedPreset,
    batchRenamePattern,
    setGlobalSettings,
    applyGlobalToAll,
    setBatchRenamePattern,
    applyBatchRename,
    setSelectedPreset,
  } = useImageStore();

  const [isRenaming, setIsRenaming] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  // Read actual available device concurrency
  const hardwareConcurrency = typeof navigator !== 'undefined' ? (navigator.hardwareConcurrency || 4) : 4;
  const activeWorkers = Math.max(1, hardwareConcurrency - 1);

  const handleApplyGlobalChanges = () => {
    applyGlobalToAll();
  };

  const handleRenameTrigger = () => {
    applyBatchRename();
    setIsRenaming(true);
    setTimeout(() => setIsRenaming(false), 1500);
  };

  return (
    <div
      id="side-compression-panel"
      className="p-6 rounded-2xl border border-zinc-850 bg-zinc-900/40 backdrop-blur-xl h-full space-y-6 flex flex-col justify-between"
    >
      <div className="space-y-6">
        {/* Title branding matching theme visual identity */}
        <div className="flex items-center space-x-3 pb-4 border-b border-zinc-800/50">
          <div className="w-8 h-8 bg-indigo-600 rounded-lg flex items-center justify-center shadow-[0_0_15px_rgba(79,70,229,0.4)]">
            <Sliders className="w-4 h-4 text-white" />
          </div>
          <div>
            <h2 className="text-sm font-sans font-bold text-zinc-100 tracking-tight">
              Output Configuration
            </h2>
            <p className="text-[10px] text-zinc-500 font-mono tracking-wider uppercase">ImageFlow Engine</p>
          </div>
        </div>

        {/* Format Select override (3 Grid Layout matching mockup exactly) */}
        <div className="space-y-2.5">
          <label className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold block">
            Format Extensions
          </label>
          <div className="grid grid-cols-2 gap-2">
            {(['avif', 'webp'] as ImageFormat[]).map((fmt) => {
              const isActive = globalSettings.format === fmt;
              return (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setGlobalSettings({ format: fmt })}
                  className={`py-3 text-center text-xs font-bold rounded-xl font-sans transition-all cursor-pointer ${
                    isActive
                      ? 'bg-indigo-600 border border-indigo-500 text-white shadow-[0_0_20px_rgba(79,70,229,0.3)] scale-[1.02]'
                      : 'bg-zinc-950/40 border border-zinc-800/80 text-zinc-500 hover:text-zinc-300 hover:bg-zinc-900/45'
                  }`}
                >
                  {fmt.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>

        {/* Width selection */}
        <div className="space-y-2">
          <label className="text-[10px] uppercase tracking-wider text-zinc-500 font-bold block">
            Target Max Width (Presets)
          </label>
          <div className="flex gap-1.5 flex-wrap">
            {[320, 640, 800, 1080, 1200, 1920].map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => setGlobalSettings({ width: w })}
                className={`px-2.5 py-1.5 rounded-lg text-[10px] font-mono transition-all cursor-pointer ${
                  globalSettings.width === w
                    ? 'bg-indigo-600 text-white font-bold shadow-[0_0_10px_rgba(79,70,229,0.3)]'
                    : 'bg-zinc-950/40 border border-zinc-800 hover:bg-zinc-900/40 text-zinc-400'
                }`}
              >
                {w}px
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 pt-1">
            <input
              type="number"
              value={globalSettings.width}
              min={32}
              max={8000}
              onChange={(e) => setGlobalSettings({ width: parseInt(e.target.value) || 1200 })}
              className="w-20 px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 font-mono focus:outline-none focus:border-indigo-500/50"
            />
            <span className="text-[11px] font-mono text-zinc-500">Custom target width limit</span>
          </div>
        </div>

        {/* Quality sliders overrides */}
        {globalSettings.format !== 'png' && (
          <div className="space-y-2">
            <div className="flex justify-between items-center text-[10px] uppercase tracking-wider text-zinc-500 font-bold mb-1">
              <span>Quality</span>
              <span className="text-indigo-400 font-bold">{globalSettings.quality}%</span>
            </div>
            
            <div className="relative flex items-center py-1">
              <input
                type="range"
                min="5"
                max="100"
                value={globalSettings.quality}
                onChange={(e) => setGlobalSettings({ quality: parseInt(e.target.value) })}
                className="w-full h-1.5 bg-zinc-950 border border-zinc-850 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
            </div>
          </div>
        )}

        {/* Adaptive checklist rules */}
        <div className="space-y-2.5 pt-4 border-t border-zinc-800/60">
          {globalSettings.format !== 'png' && (
            <label className="flex items-center justify-between text-xs text-zinc-300 hover:text-white cursor-pointer select-none group">
              <span className="flex items-center gap-1.5 font-medium transition-colors group-hover:text-white">
                <Sparkles className="w-3.5 h-3.5 text-indigo-400" />
                Adaptive Perceptual Search
              </span>
              <div 
                onClick={() => setGlobalSettings({ adaptive: !globalSettings.adaptive })}
                className={`w-8 h-4 rounded-full relative transition-colors cursor-pointer ${
                  globalSettings.adaptive ? 'bg-indigo-600' : 'bg-zinc-850'
                }`}
              >
                <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${
                  globalSettings.adaptive ? 'right-0.5' : 'left-0.5'
                }`} />
              </div>
            </label>
          )}

          <label className="flex items-center justify-between text-xs text-zinc-300 hover:text-white cursor-pointer select-none group">
            <span className="flex items-center gap-1.5 font-medium">Smart Sharpener</span>
            <div 
              onClick={() => setGlobalSettings({ sharpen: !globalSettings.sharpen })}
              className={`w-8 h-4 rounded-full relative transition-colors cursor-pointer ${
                globalSettings.sharpen ? 'bg-indigo-600' : 'bg-zinc-850'
              }`}
            >
              <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${
                globalSettings.sharpen ? 'right-0.5' : 'left-0.5'
              }`} />
            </div>
          </label>

          <label className="flex items-center justify-between text-xs text-zinc-300 hover:text-white cursor-pointer select-none group">
            <span className="flex items-center gap-1.5 font-medium">Remove Metadata headers</span>
            <div 
              onClick={() => setGlobalSettings({ removeMetadata: !globalSettings.removeMetadata })}
              className={`w-8 h-4 rounded-full relative transition-colors cursor-pointer ${
                globalSettings.removeMetadata ? 'bg-indigo-600' : 'bg-zinc-850'
              }`}
            >
              <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${
                globalSettings.removeMetadata ? 'right-0.5' : 'left-0.5'
              }`} />
            </div>
          </label>

          <label className="flex items-center justify-between text-xs text-zinc-300 hover:text-white cursor-pointer select-none group">
            <span className="flex items-center gap-1.5 font-medium group-hover:text-white">
              <Layers className="w-3.5 h-3.5 text-cyan-400" />
              Responsive size variants
            </span>
            <div 
              onClick={() => setGlobalSettings({ generateVariants: !globalSettings.generateVariants })}
              className={`w-8 h-4 rounded-full relative transition-colors cursor-pointer ${
                globalSettings.generateVariants ? 'bg-indigo-600' : 'bg-zinc-850'
              }`}
            >
              <div className={`absolute top-0.5 w-3 h-3 bg-white rounded-full transition-all ${
                globalSettings.generateVariants ? 'right-0.5' : 'left-0.5'
              }`} />
            </div>
          </label>
        </div>

        {/* Rename utility panels */}
        <div className="space-y-2 pt-4 border-t border-zinc-800/60">
          <div className="flex items-center justify-between">
            <label className="text-[10px] uppercase tracking-wider text-zinc-550 font-bold block">
              Rename Output Pattern
            </label>
            <button
              onClick={() => setShowHelp(!showHelp)}
              className="p-1 rounded text-zinc-500 hover:text-zinc-300 transition-colors"
              title="Show Tags"
            >
              <HelpCircle className="w-3.5 h-3.5" />
            </button>
          </div>

          {showHelp && (
            <div className="p-3 rounded-lg bg-zinc-950 border border-zinc-850 text-[10px] font-mono text-zinc-400 space-y-1">
              <p className="font-semibold text-zinc-300">Replacement tags:</p>
              <p><b className="text-zinc-150">[name]</b>: Original name</p>
              <p><b className="text-zinc-150">[width]</b>: Limit width</p>
              <p><b className="text-zinc-150">[format]</b>: Extension type</p>
            </div>
          )}

          <div className="flex gap-1.5">
            <input
              type="text"
              value={batchRenamePattern}
              onChange={(e) => setBatchRenamePattern(e.target.value)}
              placeholder="e.g. opt-[name]"
              className="flex-1 px-3 py-2 rounded-xl bg-zinc-950/60 border border-zinc-800 text-xs text-zinc-200 font-mono focus:outline-none focus:border-zinc-700"
            />
            <button
              onClick={handleRenameTrigger}
              className={`px-3 py-2 font-sans font-bold text-xs rounded-xl transition-all cursor-pointer ${
                isRenaming
                  ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                  : 'bg-zinc-950/40 border border-zinc-800 text-zinc-350 hover:bg-zinc-900/40'
              }`}
            >
              {isRenaming ? 'Ready!' : 'Apply'}
            </button>
          </div>
        </div>
      </div>

      {/* Dynamic WASM Worker tracker at the bottom of the sidebar panel */}
      <div className="pt-4 border-t border-zinc-800/60 space-y-4">
        <div className="p-4 rounded-xl bg-zinc-950/50 border border-zinc-850/60">
          <div className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold mb-2 flex items-center gap-1">
            <Cpu className="w-3.5 h-3.5 text-indigo-400" />
            WASM Pipeline Status
          </div>
          <div className="flex space-x-1">
            {Array.from({ length: 8 }).map((_, i) => (
              <div
                key={i}
                className="flex-1 h-2.5 bg-zinc-900 border border-zinc-800 rounded-sm overflow-hidden"
              >
                <div
                  className={`h-full bg-gradient-to-t from-indigo-600 to-indigo-400 transition-all duration-1000 ${
                    i < activeWorkers ? 'w-full animate-pulse' : 'w-0'
                  }`}
                />
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between mt-2.5 text-[9px] text-zinc-500 font-mono">
            <span>Workers: {activeWorkers}/{hardwareConcurrency} Active</span>
            <span className="text-indigo-400 uppercase tracking-wider font-semibold">100% Client GPU</span>
          </div>
        </div>

        <button
          onClick={handleApplyGlobalChanges}
          disabled={images.length === 0}
          className="w-full flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-zinc-950/80 hover:bg-zinc-900/80 border border-zinc-800 text-zinc-300 font-sans font-bold text-xs active:scale-95 transition-all disabled:opacity-40 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Overwrite All Settings
        </button>

        {images.length > 0 && (
          <JSZipLoader />
        )}
      </div>
    </div>
  );
};
