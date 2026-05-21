import React from 'react';
import { useImageStore } from '../store/ImageStoreContext';
import { HardDrive, FileDown, Percent, Zap } from 'lucide-react';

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
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      <div className="p-4 rounded-xl bg-zinc-900/40 border border-zinc-800/30">
        <div className="flex items-center gap-2 mb-2">
          <HardDrive className="w-3.5 h-3.5 text-zinc-500" />
          <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">Original</span>
        </div>
        <span className="text-base font-semibold text-zinc-100">{formatBytes(totalOriginalSizeBytes)}</span>
        <span className="text-[10px] text-zinc-600 block">{images.length} arquivos</span>
      </div>

      <div className="p-4 rounded-xl bg-zinc-900/40 border border-zinc-800/30">
        <div className="flex items-center gap-2 mb-2">
          <FileDown className="w-3.5 h-3.5 text-indigo-400" />
          <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">Otimizado</span>
        </div>
        <span className="text-base font-semibold text-indigo-400">{formatBytes(totalOptimizedSizeBytes)}</span>
        <span className="text-[10px] text-zinc-600 block">{doneImages.length}/{images.length} processados</span>
      </div>

      <div className="p-4 rounded-xl bg-zinc-900/40 border border-zinc-800/30">
        <div className="flex items-center gap-2 mb-2">
          <Percent className="w-3.5 h-3.5 text-emerald-400" />
          <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">Redução</span>
        </div>
        <span className="text-base font-semibold text-emerald-400">{savingsPercent > 0 ? `-${savingsPercent.toFixed(1)}%` : '—'}</span>
        <span className="text-[10px] text-zinc-600 block">média calculada</span>
      </div>

      <div className="p-4 rounded-xl bg-zinc-900/40 border border-zinc-800/30">
        <div className="flex items-center gap-2 mb-2">
          <Zap className="w-3.5 h-3.5 text-amber-400" />
          <span className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">Velocidade</span>
        </div>
        <span className="text-base font-semibold text-zinc-100">{averageDuration}s</span>
        <span className="text-[10px] text-zinc-600 block">por imagem</span>
      </div>
    </div>
  );
};