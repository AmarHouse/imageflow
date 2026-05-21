import React, { useState } from 'react';
import { ImageItem, ImageFormat, FitMode } from '../types';
import { useImageStore } from '../store/ImageStoreContext';
import { Trash2, Play, CheckCircle, AlertTriangle, Download, Eye, ZoomIn } from 'lucide-react';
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

  const handleCardClick = () => {
    if (image.status === 'done' && image.result) {
      setActivePreviewId(image.id);
    }
  };

  return (
    <div
      onClick={handleCardClick}
      className={`group relative rounded-lg overflow-hidden border transition-all duration-200 cursor-pointer ${
        image.status === 'processing'
          ? 'border-gray-600 bg-zinc-800'
          : image.status === 'done'
          ? 'border-zinc-700 bg-zinc-800/50 hover:border-zinc-600 hover:shadow-lg'
          : image.status === 'failed'
          ? 'border-red-900 bg-zinc-800'
          : 'border-zinc-700 bg-zinc-800/30 hover:border-zinc-600'
      }`}
    >
      {/* Thumbnail */}
      <div className="relative aspect-[4/3] bg-zinc-900 overflow-hidden">
        <img
          src={image.originalUrl}
          alt={image.name}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
          loading="lazy"
        />

        {/* Zoom indicator on hover */}
        {image.status === 'done' && (
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-all duration-300 flex items-center justify-center opacity-0 group-hover:opacity-100">
            <div className="p-2 rounded-full bg-black/50 text-white">
              <ZoomIn className="w-5 h-5" />
            </div>
          </div>
        )}

        {/* Processing overlay */}
        {image.status === 'processing' && (
          <div className="absolute inset-0 bg-zinc-900/90 flex flex-col items-center justify-center gap-2">
            <div className="relative w-12 h-12">
              <svg className="w-full h-full transform -rotate-90" viewBox="0 0 48 48">
                <circle cx="24" cy="24" r="20" className="stroke-zinc-700 fill-none" strokeWidth="4" />
                <circle
                  cx="24" cy="24" r="20"
                  className="stroke-zinc-400 fill-none"
                  strokeWidth="4"
                  strokeDasharray={125.6}
                  strokeDashoffset={125.6 - (125.6 * image.progress) / 100}
                  strokeLinecap="round"
                />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-xs font-mono text-zinc-300">
                {Math.round(image.progress)}%
              </span>
            </div>
            <span className="text-[10px] text-zinc-400 font-medium animate-pulse">Otimizando...</span>
          </div>
        )}

        {/* Failed overlay */}
        {image.status === 'failed' && (
          <div className="absolute inset-0 bg-zinc-900/90 flex flex-col items-center justify-center p-4 text-center">
            <AlertTriangle className="w-6 h-6 text-amber-500 mb-2" />
            <span className="text-[11px] text-zinc-300 mb-2">{image.error || 'Falha na otimização'}</span>
            <button
              onClick={(e) => { e.stopPropagation(); optimizeImage(image.id); }}
              className="px-3 py-1 rounded bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 text-[10px] font-medium transition-all cursor-pointer"
            >
              Tentar novamente
            </button>
          </div>
        )}

        {/* Action buttons */}
        <div className="absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={(e) => { e.stopPropagation(); removeImage(image.id); }}
            className="p-1.5 rounded bg-black/60 hover:bg-red-500/80 text-white transition-colors cursor-pointer"
            title="Remover"
          >
            <Trash2 className="w-3 h-3" />
          </button>
        </div>

        {/* Status badges */}
        {image.status === 'done' && (
          <div className="absolute bottom-2 left-2 flex items-center gap-1 px-2 py-0.5 rounded bg-black/60 text-emerald-400 text-[9px] font-medium">
            <CheckCircle className="w-3 h-3" />
            PRONTO
          </div>
        )}

        {/* Category badge */}
        <div className="absolute top-2 left-2">
          <span className="px-2 py-0.5 rounded text-[9px] font-medium bg-black/60 text-zinc-300">
            {image.category === 'photo' ? '📷 Foto' : image.category === 'ui' ? '🖥️ UI' : '🎨 Logo'}
          </span>
        </div>
      </div>

      {/* Info */}
      <div className="p-3">
        <div className="flex items-center justify-between mb-1">
          <h4 className="text-xs font-medium text-zinc-200 truncate flex-1" title={image.name}>
            {image.name}
          </h4>
          {image.status === 'done' && image.result && (
            <span className="text-[10px] font-mono text-emerald-400 ml-2">-{image.result.reduction.toFixed(1)}%</span>
          )}
        </div>
        <div className="flex items-center justify-between text-[10px] text-zinc-500">
          <span>{image.originalWidth} × {image.originalHeight}</span>
          <span>{formatBytes(image.originalSize)}</span>
        </div>

        {/* Result stats */}
        {image.status === 'done' && image.result && (
          <div className="mt-2 pt-2 border-t border-zinc-700/50">
            <div className="flex items-center justify-between text-[10px]">
              <span className="text-zinc-400 font-medium">{image.result.format.toUpperCase()}</span>
              <span className="text-zinc-500">{image.result.width} × {image.result.height}</span>
              <span className="text-zinc-500">{formatBytes(image.result.size)}</span>
            </div>
          </div>
        )}

        {/* Actions */}
        <div className="mt-3 flex gap-2" onClick={(e) => e.stopPropagation()}>
          {image.status === 'done' ? (
            <>
              <button
                onClick={() => setActivePreviewId(image.id)}
                className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded border border-zinc-600 text-zinc-300 hover:bg-zinc-700 hover:text-white text-[10px] font-medium transition-all cursor-pointer"
              >
                <Eye className="w-3 h-3" />
                Comparar
              </button>
              
              <a
                href={image.result?.url}
                download={getOutputFilename(image.name, image.settings.customName, image.result?.format || image.settings.format)}
                className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded bg-zinc-300 hover:bg-white text-zinc-900 text-[10px] font-medium transition-all cursor-pointer"
              >
                <Download className="w-3 h-3" />
                Download
              </a>
            </>
          ) : (
            <button
              onClick={() => optimizeImage(image.id)}
              disabled={image.status === 'processing'}
              className="flex-1 flex items-center justify-center gap-1 py-1.5 rounded bg-zinc-700 hover:bg-zinc-600 text-zinc-200 text-[10px] font-medium transition-all disabled:opacity-50 cursor-pointer"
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