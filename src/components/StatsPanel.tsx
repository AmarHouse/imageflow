import React from 'react';
import { useImageStore } from '../store/ImageStoreContext';
import { Sparkles, Cpu, Archive, Percent, Zap } from 'lucide-react';

export const StatsPanel: React.FC = () => {
  const { images } = useImageStore();

  const totalOriginalSizeBytes = images.reduce((acc, img) => acc + img.originalSize, 0);
  const doneImages = images.filter((img) => img.status === 'done' && img.result);
  
  const totalOptimizedSizeBytes = images.reduce((acc, img) => {
    if (img.status === 'done' && img.result) {
      return acc + img.result.size;
    }
    return acc + img.originalSize;
  }, 0);

  const doneOriginalSizePart = doneImages.reduce((acc, img) => acc + img.originalSize, 0);
  const doneOptimizedSizePart = doneImages.reduce((acc, img) => acc + (img.result?.size || 0), 0);

  const savingsPercent = doneOriginalSizePart > 0 
    ? Math.max(0, 100 - (doneOptimizedSizePart / doneOriginalSizePart) * 100) 
    : 0;

  const averageDuration = doneImages.length > 0
    ? (doneImages.reduce((acc, img) => acc + (img.result?.duration || 0), 0) / doneImages.length).toFixed(2)
    : '0';

  const formatBytes = (bytes: number, decimals = 1) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  if (images.length === 0) return null;

  return (
    <div
      id="statistics-dashboard"
      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
    >
      {/* Stat 1: Original Size */}
      <div className="p-5 rounded-2xl border border-zinc-800/40 bg-zinc-900/30 flex items-center justify-between group hover:border-zinc-700/50 transition-all shadow-[0_4px_20px_rgba(0,0,0,0.15)]">
        <div className="space-y-1">
          <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block font-bold">
            Original Payload
          </span>
          <span className="text-xl font-sans font-bold text-zinc-100 tracking-tight block">
            {formatBytes(totalOriginalSizeBytes)}
          </span>
          <span className="text-[10px] font-mono text-zinc-400 block">
            Total {images.length} files
          </span>
        </div>
        <div className="w-10 h-10 rounded-xl bg-zinc-950 border border-zinc-850 flex items-center justify-center text-zinc-400">
          <Archive className="w-4 h-4" />
        </div>
      </div>

      {/* Stat 2: Optimized Size */}
      <div className="p-5 rounded-2xl border border-zinc-800/40 bg-zinc-900/30 flex items-center justify-between group hover:border-indigo-500/30 transition-all shadow-[0_4px_20px_rgba(0,0,0,0.15)]">
        <div className="space-y-1">
          <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block font-bold">
            Optimized Size
          </span>
          <span className="text-xl font-sans font-bold text-indigo-400 tracking-tight block">
            {formatBytes(totalOptimizedSizeBytes)}
          </span>
          <span className="text-[10px] font-mono text-emerald-400 block">
            Processed: {doneImages.length} of {images.length}
          </span>
        </div>
        <div className="w-10 h-10 rounded-xl bg-zinc-950 border border-zinc-850 flex items-center justify-center text-indigo-400 shadow-[0_0_12px_rgba(99,102,241,0.2)]">
          <Sparkles className="w-4 h-4" />
        </div>
      </div>

      {/* Stat 3: Total Reduced Ratio */}
      <div className="p-5 rounded-2xl border border-zinc-800/40 bg-zinc-900/30 flex items-center justify-between group hover:border-emerald-500/30 transition-all shadow-[0_4px_20px_rgba(0,0,0,0.15)]">
        <div className="space-y-1">
          <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block font-bold">
            Average Reduction
          </span>
          <span className="text-xl font-sans font-bold text-emerald-400 tracking-tight block">
            {savingsPercent > 0 ? `-${savingsPercent.toFixed(1)}%` : '0.0%'}
          </span>
          <span className="text-[10px] font-mono text-zinc-400 block">
            Calculated perceptually
          </span>
        </div>
        <div className="w-10 h-10 rounded-xl bg-zinc-950 border border-zinc-850 flex items-center justify-center text-emerald-400 shadow-[0_0_12px_rgba(16,185,129,0.2)]">
          <Percent className="w-4 h-4" />
        </div>
      </div>

      {/* Stat 4: Processing Core Hardware Concurrency speed */}
      <div className="p-5 rounded-2xl border border-zinc-800/40 bg-zinc-900/30 flex items-center justify-between group hover:border-zinc-700/50 transition-all shadow-[0_4px_20px_rgba(0,0,0,0.15)]">
        <div className="space-y-1">
          <span className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest block font-bold">
            Average Speed
          </span>
          <span className="text-xl font-sans font-bold text-zinc-150 tracking-tight block flex items-center gap-1">
            {averageDuration}s <span className="text-[11px] font-mono font-medium text-zinc-500">/ avg</span>
          </span>
          <span className="text-[10px] font-mono text-zinc-400 block flex items-center gap-1">
            <Cpu className="w-3.5 h-3.5 text-zinc-500" />
            {Math.max(1, (navigator.hardwareConcurrency || 4) - 1)} thread processing
          </span>
        </div>
        <div className="w-10 h-10 rounded-xl bg-zinc-950 border border-zinc-850 flex items-center justify-center">
          <Zap className="w-4 h-4 text-amber-400" />
        </div>
      </div>
    </div>
  );
};
