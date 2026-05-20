import React, { useState } from 'react';
import { ImageItem, ImageFormat, FitMode } from '../types';
import { useImageStore } from '../store/ImageStoreContext';
import { Trash2, Settings2, Play, CheckCircle, Eye, AlertTriangle, Sparkles } from 'lucide-react';
import { estimateCompressedSize, getOutputFilename } from '../utils/imageProcess';

interface ImageCardProps {
  image: ImageItem;
}

export const ImageCard: React.FC<ImageCardProps> = ({ image }) => {
  const { removeImage, updateImageSettings, optimizeImage, setActivePreviewId } = useImageStore();
  const [showAdvanced, setShowAdvanced] = useState(false);

  const formatBytes = (bytes: number, decimals = 1) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  const getCategoryTheme = (cat: string) => {
    switch (cat) {
      case 'photo':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/20';
      case 'ui':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/20';
      case 'logo':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/20';
      default:
        return 'bg-zinc-500/10 text-zinc-400 border-zinc-500/20';
    }
  };

  return (
    <div
      id={`image-card-${image.id}`}
      className={`group relative flex flex-col rounded-2xl border transition-all duration-300 overflow-hidden ${
        image.status === 'processing'
          ? 'border-indigo-500 bg-zinc-900/30 shadow-[0_0_20px_rgba(79,70,229,0.15)] ring-1 ring-indigo-500/30'
          : image.status === 'done'
          ? 'border-zinc-800 bg-zinc-950/20 hover:border-indigo-500/35'
          : 'border-zinc-800 bg-zinc-900/10 hover:border-zinc-70 transition-all'
      }`}
    >
      {/* Thumbnail with overlay badges */}
      <div className="relative aspect-[3/2] w-full bg-zinc-950 overflow-hidden select-none">
        <img
          src={image.originalUrl}
          alt={image.name}
          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-103"
          referrerPolicy="no-referrer"
          loading="lazy"
        />

        {/* Dynamic processing status animation block */}
        {image.status === 'processing' && (
          <div className="absolute inset-0 bg-zinc-950/75 backdrop-blur-sm flex flex-col items-center justify-center p-4">
            <div className="relative w-12 h-12 flex items-center justify-center mb-2.5">
              <svg className="w-full h-full transform -rotate-90 animate-spin">
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  className="stroke-zinc-800 fill-none"
                  strokeWidth="3.5"
                />
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  className="stroke-indigo-500 fill-none"
                  strokeWidth="3.5"
                  strokeDasharray={125.6}
                  strokeDashoffset={125.6 - (125.6 * image.progress) / 100}
                />
              </svg>
              <span className="absolute text-[10px] font-mono text-zinc-300 font-bold">{Math.round(image.progress)}%</span>
            </div>
            <span className="text-[11px] font-mono text-indigo-400 font-semibold tracking-wider uppercase animate-pulse">
              Optimizing...
            </span>
          </div>
        )}

        {/* Hover image action */}
        {image.status === 'done' && (
          <div className="absolute inset-0 bg-zinc-950/60 opacity-0 group-hover:opacity-100 transition-opacity duration-200 flex items-center justify-center">
            <button
              onClick={() => setActivePreviewId(image.id)}
              className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-550 hover:bg-indigo-600 text-white font-sans font-bold text-xs shadow-md transition-all scale-95 group-hover:scale-100 duration-200 cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              Compare Quality
            </button>
          </div>
        )}

        {/* Category Badge labels */}
        <div className="absolute top-2 left-2 flex flex-wrap gap-1.5 pointer-events-none">
          <span className={`px-2 py-0.5 rounded-md text-[10px] font-semibold uppercase font-sans border tracking-wider bg-zinc-950/90 backdrop-blur-md ${getCategoryTheme(image.category)}`}>
            {image.category === 'photo' ? '📷 Photo' : image.category === 'ui' ? '🖥️ Screenshot' : '🎨 Graphic'}
          </span>
          <span className="px-2 py-0.5 rounded-md text-[10px] bg-zinc-950/90 backdrop-blur-md text-zinc-300 font-mono border border-zinc-800">
            {image.aspectRatioString}
          </span>
        </div>

        {/* Trash delete icon */}
        <button
          onClick={() => removeImage(image.id)}
          className="absolute top-2 right-2 p-1.5 rounded-lg bg-zinc-950/90 backdrop-blur-sm hover:bg-red-950/80 hover:text-red-400 border border-zinc-800 text-zinc-400 transition-colors cursor-pointer"
          title="Delete payload"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>

        {/* Done success indicator */}
        {image.status === 'done' && (
          <div className="absolute bottom-2 right-2 flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 text-white text-[10px] font-sans font-black shadow-lg shadow-emerald-950/40 border border-emerald-500/30">
            <CheckCircle className="w-3.5 h-3.5" />
            READY
          </div>
        )}

        {image.status === 'failed' && (
          <div className="absolute inset-0 bg-zinc-950/80 backdrop-blur-sm flex flex-col items-center justify-center p-4 text-center">
            <AlertTriangle className="w-8 h-8 text-amber-500 mb-2" />
            <span className="text-xs font-medium text-zinc-100 px-3">{image.error || 'Optimization failed'}</span>
            <button
              onClick={() => optimizeImage(image.id)}
              className="mt-3 px-3 py-1.5 rounded bg-amber-500/20 text-amber-400 hover:bg-amber-500/30 font-sans font-bold text-[11px] border border-amber-500/30 transition-all cursor-pointer"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      {/* Under Content details */}
      <div className="flex-1 flex flex-col p-4">
        <div className="mb-3.5">
          <h4
            className="text-sm font-sans font-bold text-zinc-100 truncate mb-1"
            title={image.settings.customName || image.name}
          >
            {image.settings.customName || image.name}
          </h4>
          <div className="flex items-center justify-between text-xs font-mono text-zinc-450">
            <span>
              {image.originalWidth} • {image.originalHeight} px
            </span>
            <span>{formatBytes(image.originalSize)}</span>
          </div>
        </div>

        {/* Projeção de Output Estimada (Pending cards only) */}
        {image.status !== 'done' && image.status !== 'processing' && (
          <div className="mb-4 p-3 rounded-xl bg-zinc-950 border border-zinc-900/60 shadow-inner">
            <div className="text-[9px] font-mono text-zinc-500 uppercase tracking-widest mb-1.5 font-bold">
              Projeção de Output
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
              <div>
                <span className="text-zinc-500 block text-[9px] uppercase font-bold">Est. Size:</span>
                <span className="text-indigo-400 font-bold">
                  ~ {formatBytes(
                    estimateCompressedSize(
                      image.originalSize,
                      image.originalWidth,
                      image.originalHeight,
                      image.settings.targetWidth,
                      image.settings.targetHeight,
                      image.settings.format,
                      image.settings.quality,
                      image.category
                    ).avg
                  )}
                </span>
              </div>
              <div className="text-right">
                <span className="text-zinc-550 block text-[9px] uppercase font-bold text-right">Target Res:</span>
                <span className="text-zinc-300 font-bold">
                  {image.settings.targetWidth} × {image.settings.targetHeight} px
                </span>
              </div>
            </div>
            <div className="mt-2 pt-2 border-t border-zinc-900/60 flex justify-between text-[9px] font-mono text-zinc-500">
              <span className="uppercase text-amber-500/80 font-bold">{image.settings.format} • {image.settings.quality}%</span>
              <span className="text-emerald-500 font-bold">
                Redução: ~{
                  estimateCompressedSize(
                    image.originalSize,
                    image.originalWidth,
                    image.originalHeight,
                    image.settings.targetWidth,
                    image.settings.targetHeight,
                    image.settings.format,
                    image.settings.quality,
                    image.category
                  ).savingsPercent
                }%
              </span>
            </div>
          </div>
        )}

        {/* Quality stats after Optimized done style comparison */}
        {image.status === 'done' && image.result && (
          <div className="mb-4 p-3 rounded-xl bg-indigo-500/5 border border-indigo-500/10">
            <div className="grid grid-cols-2 gap-2 text-[11px] font-mono">
              <div>
                <span className="text-zinc-500 block">Optimized:</span>
                <span className="text-indigo-400 font-bold">{formatBytes(image.result.size)}</span>
              </div>
              <div className="text-right">
                <span className="text-zinc-500 block">Savings:</span>
                <span className="text-emerald-400 font-bold">
                  -{image.result.reduction.toFixed(1)}%
                </span>
              </div>
            </div>
            <div className="mt-2 text-[10px] text-zinc-550 flex items-center justify-between font-mono">
              <span className="uppercase text-indigo-400 font-bold">
                {image.result.format}
              </span>
              <span>Time: {image.result.duration}s</span>
            </div>
          </div>
        )}

        {/* Advanced accordion panels */}
        <div
          className={`space-y-3.5 overflow-hidden transition-all duration-300 ${
            showAdvanced ? 'max-h-[350px] opacity-100 pb-3 mt-1' : 'max-h-0 opacity-0'
          }`}
        >
          {/* Custom Rename */}
          <div>
            <label className="text-[10px] uppercase font-bold text-zinc-500 block mb-1">Custom Name</label>
            <input
              type="text"
              value={image.settings.customName}
              onChange={(e) => updateImageSettings(image.id, { customName: e.target.value })}
              className="w-full px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-850 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500/50 font-mono"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            {/* Format override */}
            <div>
              <label className="text-[10px] uppercase font-bold text-zinc-500 block mb-1">Format</label>
              <select
                value={image.settings.format}
                onChange={(e) => updateImageSettings(image.id, { format: e.target.value as ImageFormat })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-850 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500/50 font-sans cursor-pointer"
              >
                <option value="avif">AVIF (Best)</option>
                <option value="webp">WebP</option>
              </select>
            </div>

            {/* Fit mode override */}
            <div>
              <label className="text-[10px] uppercase font-bold text-zinc-500 block mb-1">Fit Mode</label>
              <select
                value={image.settings.fit}
                onChange={(e) => updateImageSettings(image.id, { fit: e.target.value as FitMode })}
                className="w-full px-2.5 py-1.5 rounded-lg bg-zinc-950 border border-zinc-850 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500/50 font-sans cursor-pointer"
              >
                <option value="inside">Inside</option>
                <option value="cover">Cover</option>
                <option value="contain">Contain</option>
              </select>
            </div>
          </div>

          {/* Width limits override */}
          <div>
            <label className="text-[10px] uppercase font-bold text-zinc-500 block mb-1">Target Width</label>
            <div className="flex items-center gap-2">
              <input
                type="number"
                value={image.settings.targetWidth}
                min={32}
                max={4000}
                onChange={(e) => updateImageSettings(image.id, { targetWidth: parseInt(e.target.value) || 1200 })}
                className="w-24 px-3 py-1.5 rounded-lg bg-zinc-950 border border-zinc-850 text-xs text-zinc-200 font-mono focus:outline-none focus:border-indigo-500/50"
              />
              <span className="text-[10px] font-mono text-zinc-500 uppercase">
                Height: ~{image.settings.targetHeight}px
              </span>
            </div>
          </div>

          {/* Quality target slider */}
          {image.settings.format !== 'png' && (
            <div>
              <div className="flex justify-between text-[10px] uppercase font-bold text-zinc-500 mb-1">
                <span>Quality</span>
                <span className="text-indigo-400 font-bold">{image.settings.quality}%</span>
              </div>
              <input
                type="range"
                min="5"
                max="100"
                value={image.settings.quality}
                onChange={(e) => updateImageSettings(image.id, { quality: parseInt(e.target.value) })}
                className="w-full h-1 bg-zinc-950 rounded-lg appearance-none cursor-pointer accent-indigo-500"
              />
            </div>
          )}

          {/* Micro Toggles */}
          <div className="space-y-2 pt-2 border-t border-zinc-850/60">
            {image.settings.format !== 'png' && (
              <label className="flex items-center justify-between text-xs text-zinc-300 hover:text-white cursor-pointer select-none group">
                <span className="flex items-center gap-1">
                  <Sparkles className="w-3.5 h-3.5 text-indigo-400 inline" />
                  Adaptive Perceptual Search
                </span>
                <div 
                  onClick={() => updateImageSettings(image.id, { adaptiveCompression: !image.settings.adaptiveCompression })}
                  className={`w-7 h-3.5 rounded-full relative transition-colors cursor-pointer ${
                    image.settings.adaptiveCompression ? 'bg-indigo-600' : 'bg-zinc-800'
                  }`}
                >
                  <div className={`absolute top-0.5 w-2.5 h-2.5 bg-white rounded-full transition-all ${
                    image.settings.adaptiveCompression ? 'right-0.5' : 'left-0.5'
                  }`} />
                </div>
              </label>
            )}

            <label className="flex items-center justify-between text-xs text-zinc-300 hover:text-white cursor-pointer select-none group">
              <span>Subtle contraster sharpening</span>
              <div 
                onClick={() => updateImageSettings(image.id, { sharpen: !image.settings.sharpen })}
                className={`w-7 h-3.5 rounded-full relative transition-colors cursor-pointer ${
                  image.settings.sharpen ? 'bg-indigo-600' : 'bg-zinc-800'
                }`}
              >
                <div className={`absolute top-0.5 w-2.5 h-2.5 bg-white rounded-full transition-all ${
                  image.settings.sharpen ? 'right-0.5' : 'left-0.5'
                }`} />
              </div>
            </label>

            <label className="flex items-center justify-between text-xs text-zinc-300 hover:text-white cursor-pointer select-none group">
              <span>Wipe EXIF metadata headers</span>
              <div 
                onClick={() => updateImageSettings(image.id, { removeMetadata: !image.settings.removeMetadata })}
                className={`w-7 h-3.5 rounded-full relative transition-colors cursor-pointer ${
                  image.settings.removeMetadata ? 'bg-indigo-600' : 'bg-zinc-800'
                }`}
              >
                <div className={`absolute top-0.5 w-2.5 h-2.5 bg-white rounded-full transition-all ${
                  image.settings.removeMetadata ? 'right-0.5' : 'left-0.5'
                }`} />
              </div>
            </label>
          </div>
        </div>

        {/* Card Actions Footer bar */}
        <div className="mt-auto pt-4 flex gap-2 border-t border-zinc-800/40">
          <button
            onClick={() => setShowAdvanced(!showAdvanced)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border font-sans font-bold text-xs transition-colors cursor-pointer active:scale-95 ${
              showAdvanced
                ? 'bg-zinc-950 border-zinc-800 text-zinc-200'
                : 'bg-transparent border-zinc-850 hover:border-zinc-750 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            Config
          </button>

          {image.status === 'done' ? (
            <div className="flex-1 flex gap-2">
              <button
                onClick={() => setActivePreviewId(image.id)}
                className="flex-1 flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-zinc-950 hover:bg-zinc-900 border border-zinc-800 text-zinc-350 hover:text-zinc-200 font-sans font-bold text-xs active:scale-95 transition-all cursor-pointer"
                title="Compara original e otimizado"
              >
                <Eye className="w-3.5 h-3.5 text-zinc-400" />
                Compare
              </button>
              
              <a
                href={image.result?.url}
                download={getOutputFilename(image.name, image.settings.customName, image.result?.format || image.settings.format)}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-650 hover:bg-indigo-600 text-white font-sans font-bold text-xs active:scale-95 transition-all cursor-pointer text-center border border-indigo-600 shadow-[0_0_12px_rgba(79,70,229,0.25)]"
                title="Baixar imagem otimizada"
              >
                <svg className="w-3.5 h-3.5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4"></path>
                </svg>
                Download
              </a>
            </div>
          ) : (
            <button
              onClick={() => optimizeImage(image.id)}
              disabled={image.status === 'processing'}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-sans font-bold text-xs active:scale-95 transition-all disabled:opacity-50 cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              Optimize
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
