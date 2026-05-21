import React, { useState } from 'react';
import { ImageItem, ImageFormat, FitMode } from '../types';
import { useImageStore } from '../store/ImageStoreContext';
import { Trash2, Play, CheckCircle, AlertTriangle, Download, Eye } from 'lucide-react';
import { getOutputFilename } from '../utils/imageProcess';

interface ImageCardProps {
  image: ImageItem;
}

export const ImageCard: React.FC<ImageCardProps> = ({ image }) => {
  const { removeImage, updateImageSettings, optimizeImage, setActivePreviewId } = useImageStore();

  const formatBytes = (bytes: number, decimals = 1) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  return (
    <div
      className={`group relative rounded-xl overflow-hidden border transition-all duration-200 ${
        image.status === 'processing'
          ? 'border-indigo-500/50 bg-zinc-900/40'
          : image.status === 'done'
          ? 'border-zinc-800/30 bg-zinc-900/20 hover:border-zinc-700/40'
          : image.status === 'failed'
          ? 'border-red-900/30 bg-zinc-900/20'
          : 'border-zinc-800/20 bg-zinc-900/10 hover:border-zinc-700/30'
      }`}
    >
      {/* Thumbnail */}
      <div className="relative aspect-[4/3] bg-zinc-950 overflow-hidden">
        <img
          src={image.originalUrl}
          alt={image.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
          loading="lazy"
        />

        {/* Processing overlay */}
        {image.status === 'processing' && (
          <div className="absolute inset-0 bg-zinc-950/80 flex flex-col items-center justify-center">
            <div className="relative w-12 h-12 mb-2">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 48 48">
                <circle cx="24" cy="24" r="20" className="stroke-zinc-800 fill-none" strokeWidth="4" />
                <circle
                  cx="24" cy="24" r="20"
                  className="stroke-indigo-500 fill-none"
                  strokeWidth="4"
                  strokeDasharray={125.6}
                  strokeDashoffset={125.6 - (125.6 * image.progress) / 100}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-[10px] font-mono text-zinc-300">
                {Math.round(image.progress)}%
              </span>
            </div>
            <span className="text-[10px] text-indigo-400 font-medium animate-pulse">Otimizando...</span>
          </div>
        )}

        {/* Failed overlay */}
        {image.status === 'failed' && (
          <div className="absolute inset-0 bg-zinc-950/80 flex flex-col items-center justify-center p-4 text-center">
            <AlertTriangle className="w-6 h-6 text-amber-500 mb-2" />
            <span className="text-[11px] text-zinc-300 mb-2">{image.error || 'Falha na otimização'}</span>
            <button
              onClick={(e) => { e.stopPropagation(); optimizeImage(image.id); }}
              className="px-3 py-1 rounded-md bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 text-[10px] font-medium border border-amber-500/20 transition-all cursor-pointer"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {/* Category badge */}
        <div className="absolute top-2 left-2">
          <span className="px-2 py-0.5 rounded-md text-[9px] font-medium bg-zinc-950/80 text-zinc-400 border border-zinc-800/50">
            {image.category === 'photo' ? '📷 Foto' : image.category === 'ui' ? '🖥️ UI' : '🎨 Logo'}
          </span>
        </div>

        {/* Delete button */}
        <button
          onClick={(e) => { e.stopPropagation(); removeImage(image.id); }}
          className="absolute top-2 right-2 p-1.5 rounded-md bg-zinc-950/80 border border-zinc-800/50 text-zinc-500 hover:text-red-400 hover:border-red-900/50 transition-all opacity-0 group-hover:opacity-100 cursor-pointer"
        >
          <Trash2 className="w-3 h-3" />
        </button>

        {/* Done badge */}
        {image.status === 'done' && (
          <div className="absolute bottom-2 right-2 flex items-center gap-1 px-2 py-1 rounded-md bg-emerald-500/20 text-emerald-400 border border-emerald-500/20 text-[9px] font-medium">
            <CheckCircle className="w-3 h-3" />
            PRONTO
          </div>
        )}
      </div>

      {/* Info */}
      <div className="p-3">
        <h4 className="text-xs font-medium text-zinc-200 truncate mb-1" title={image.name}>
          {image.name}
        </h4>
        <div className="flex items-center justify-between text-[10px] text-zinc-500">
          <span>{image.originalWidth} × {image.originalHeight}</span>
          <span>{formatBytes(image.originalSize)}</span>
        </div>

        {/* Result stats */}
        {image.status === 'done' && image.result && (
          <div className="mt-2 pt-2 border-t border-zinc-800/20">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-indigo-400 font-medium">{image.result.format.toUpperCase()}</span>
              <span className="text-emerald-400 font-medium">-{image.result.reduction.toFixed(1)}%</span>
            </div>
            <div className="text-[10px] text-zinc-500 mt-0.5">
              {image.result.width} × {image.result.height} • {formatBytes(image.result.size)}
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-3 flex gap-2">
          {image.status === 'done' ? (
            <>
              <button
                onClick={() => setActivePreviewId(image.id)}
                className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-md border border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 text-[10px] font-medium transition-all cursor-pointer"
              >
                <Eye className="w-3 h-3" />
                Comparar
              </button>
              
              <a
                href={image.result?.url}
                download={getOutputFilename(image.name, image.settings.customName, image.result?.format || image.settings.format)}
                className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-md bg-indigo-500 hover:bg-indigo-400 text-white text-[10px] font-medium transition-all cursor-pointer"
              >
                <Download className="w-3 h-3" />
                Download
              </a>
            </>
          ) : (
            <button
              onClick={() => optimizeImage(image.id)}
              disabled={image.status === 'processing'}
              className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded-md bg-indigo-500 hover:bg-indigo-400 text-white text-[10px] font-medium transition-all disabled:opacity-50 cursor-pointer"
            >
              <Play className="w-3 h-3" />
              Otimizar
            </button>
          )}
        </div>
      </div>
    </div>
  );
};