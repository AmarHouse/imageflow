import React, { useState } from 'react';
import { useImageStore } from '../store/ImageStoreContext';
import { PRESETS, PresetType, ImageFormat } from '../types';
import { Settings2, RefreshCw, HelpCircle, Cpu, Sparkles, Layers, Trash2 } from 'lucide-react';
import { JSZipLoader } from './ZipExporter';

export const CompressionPanel: React.FC = () => {
  const {
    images,
    globalSettings,
    setGlobalSettings,
    applyGlobalToAll,
    clearAll,
    batchRenamePattern,
    setBatchRenamePattern,
    applyBatchRename,
    optimizeAll,
    isProcessingAll,
  } = useImageStore();

  const [isRenaming, setIsRenaming] = useState(false);
  const [showHelp, setShowHelp] = useState(false);

  const hardwareConcurrency = typeof navigator !== 'undefined' ? (navigator.hardwareConcurrency || 4) : 4;
  const activeWorkers = Math.max(1, hardwareConcurrency - 1);

  const handleRenameTrigger = () => {
    applyBatchRename();
    setIsRenaming(true);
    setTimeout(() => setIsRenaming(false), 1500);
  };

  const doneImages = images.filter((img) => img.status === 'done' && img.result);

  return (
    <div className="p-5 space-y-5">
      {/* Header */}
      <div className="flex items-center gap-2.5 pb-4 border-b border-zinc-800/20">
        <div className="w-7 h-7 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
          <Settings2 className="w-3.5 h-3.5 text-indigo-400" />
        </div>
        <div>
          <h2 className="text-xs font-semibold text-zinc-100">Configurações</h2>
          <p className="text-[10px] text-zinc-500">ImageFlow Engine</p>
        </div>
      </div>

      {/* Format */}
      <div className="space-y-2">
        <label className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">Formato</label>
        <div className="grid grid-cols-2 gap-2">
          {(['avif', 'webp'] as ImageFormat[]).map((fmt) => {
            const isActive = globalSettings.format === fmt;
            return (
              <button
                key={fmt}
                type="button"
                onClick={() => setGlobalSettings({ format: fmt })}
                className={`py-2.5 text-center text-xs font-medium rounded-lg transition-all cursor-pointer ${
                  isActive
                    ? 'bg-indigo-500 text-white border border-indigo-400/30'
                    : 'bg-zinc-900/50 border border-zinc-800/30 text-zinc-500 hover:text-zinc-300 hover:border-zinc-700/50'
                }`}
              >
                {fmt.toUpperCase()}
              </button>
            );
          })}
        </div>
      </div>

      {/* Width */}
      <div className="space-y-2">
        <label className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">Largura máxima</label>
        <div className="flex flex-wrap gap-1.5">
          {[320, 640, 800, 1080, 1200, 1920].map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setGlobalSettings({ width: w })}
              className={`px-2.5 py-1.5 rounded-md text-[10px] font-mono transition-all cursor-pointer ${
                globalSettings.width === w
                  ? 'bg-indigo-500/10 text-indigo-400 border border-indigo-500/20'
                  : 'bg-zinc-900/50 border border-zinc-800/30 text-zinc-500 hover:text-zinc-300'
              }`}
            >
              {w}px
            </button>
          ))}
        </div>
      </div>

      {/* Quality */}
      <div className="space-y-2">
        <div className="flex justify-between items-center text-[10px] font-medium text-zinc-500">
          <span>Qualidade</span>
          <span className="text-indigo-400">{globalSettings.quality}%</span>
        </div>
        <input
          type="range"
          min="5"
          max="100"
          value={globalSettings.quality}
          onChange={(e) => setGlobalSettings({ quality: parseInt(e.target.value) })}
          className="w-full"
        />
      </div>

      {/* Toggles */}
      <div className="space-y-2.5 pt-4 border-t border-zinc-800/20">
        <label className="flex items-center justify-between text-[11px] text-zinc-400 cursor-pointer group">
          <span className="flex items-center gap-1.5 group-hover:text-zinc-200 transition-colors">
            <Sparkles className="w-3 h-3 text-indigo-400" />
            Compressão adaptativa
          </span>
          <div 
            onClick={() => setGlobalSettings({ adaptive: !globalSettings.adaptive })}
            className={`w-7 h-3.5 rounded-full relative transition-colors cursor-pointer ${
              globalSettings.adaptive ? 'bg-indigo-500' : 'bg-zinc-800'
            }`}
          >
            <div className={`absolute top-0.5 w-2.5 h-2.5 bg-white rounded-full transition-all ${
              globalSettings.adaptive ? 'right-0.5' : 'left-0.5'
            }`} />
          </div>
        </label>

        <label className="flex items-center justify-between text-[11px] text-zinc-400 cursor-pointer group">
          <span className="flex items-center gap-1.5 group-hover:text-zinc-200 transition-colors">
            <Layers className="w-3 h-3 text-cyan-400" />
            Remover metadados
          </span>
          <div 
            onClick={() => setGlobalSettings({ removeMetadata: !globalSettings.removeMetadata })}
            className={`w-7 h-3.5 rounded-full relative transition-colors cursor-pointer ${
              globalSettings.removeMetadata ? 'bg-indigo-500' : 'bg-zinc-800'
            }`}
          >
            <div className={`absolute top-0.5 w-2.5 h-2.5 bg-white rounded-full transition-all ${
              globalSettings.removeMetadata ? 'right-0.5' : 'left-0.5'
            }`} />
          </div>
        </label>
      </div>

      {/* Rename */}
      <div className="pt-4 border-t border-zinc-800/20">
        <div className="flex items-center justify-between mb-2">
          <label className="text-[10px] font-medium text-zinc-500 uppercase tracking-wider">Renomear</label>
          <button
            onClick={() => setShowHelp(!showHelp)}
            className="text-zinc-500 hover:text-zinc-300 transition-colors"
          >
            <HelpCircle className="w-3 h-3" />
          </button>
        </div>

        {showHelp && (
          <div className="p-2.5 rounded-lg bg-zinc-900/50 border border-zinc-800/30 text-[10px] text-zinc-500 mb-2 space-y-0.5">
            <p><span className="text-zinc-300">[name]</span> - Nome original</p>
            <p><span className="text-zinc-300">[width]</span> - Largura</p>
            <p><span className="text-zinc-300">[format]</span> - Formato</p>
          </div>
        )}

        <div className="flex gap-2">
          <input
            type="text"
            value={batchRenamePattern}
            onChange={(e) => setBatchRenamePattern(e.target.value)}
            placeholder="ex: otim-[name]"
            className="flex-1 px-3 py-1.5 rounded-lg bg-zinc-900/50 border border-zinc-800/30 text-xs text-zinc-200 focus:outline-none focus:border-indigo-500/50"
          />
          <button
            onClick={handleRenameTrigger}
            className={`px-3 py-1.5 rounded-lg text-[10px] font-medium transition-all cursor-pointer ${
              isRenaming
                ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/20'
                : 'bg-zinc-900/50 border border-zinc-800/30 text-zinc-400 hover:text-zinc-200'
            }`}
          >
            {isRenaming ? 'Feito!' : 'Aplicar'}
          </button>
        </div>
      </div>

      {/* Actions */}
      <div className="pt-4 border-t border-zinc-800/20 space-y-2">
        {/* Worker status */}
        <div className="p-3 rounded-lg bg-zinc-900/30 border border-zinc-800/20">
          <div className="flex items-center gap-1.5 mb-2">
            <Cpu className="w-3 h-3 text-indigo-400" />
            <span className="text-[10px] text-zinc-500 font-medium">Processamento</span>
          </div>
          <div className="flex gap-0.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex-1 h-2 rounded-sm bg-zinc-800/50 overflow-hidden">
                <div
                  className={`h-full bg-indigo-500/50 transition-all duration-1000 ${
                    i < activeWorkers ? 'w-full' : 'w-0'
                  }`}
                />
              </div>
            ))}
          </div>
          <div className="flex items-center justify-between mt-1.5 text-[9px] text-zinc-600">
            <span>{activeWorkers} Workers ativos</span>
            <span className="text-indigo-400">100% local</span>
          </div>
        </div>

        {/* Overwrite All */}
        <button
          onClick={applyGlobalToAll}
          disabled={images.length === 0}
          className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg bg-zinc-900/50 border border-zinc-800/30 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700/50 text-[11px] font-medium transition-all disabled:opacity-40 cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
          Aplicar a todas
        </button>

        {/* Clear All */}
        <button
          onClick={clearAll}
          disabled={images.length === 0}
          className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-lg border border-zinc-800/30 text-zinc-500 hover:text-red-400 hover:border-red-900/30 text-[11px] font-medium transition-all disabled:opacity-40 cursor-pointer"
        >
          <Trash2 className="w-3 h-3" />
          Limpar tudo
        </button>
      </div>

      {/* Download ZIP */}
      {doneImages.length > 0 && (
        <div className="pt-2">
          <JSZipLoader className="flex-1" />
        </div>
      )}
    </div>
  );
};