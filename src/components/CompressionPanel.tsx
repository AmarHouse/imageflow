import React, { useState } from 'react';
import { useImageStore } from '../store/ImageStoreContext';
import { PRESETS, PresetType, ImageFormat, FitMode } from '../types';
import { Settings2, RefreshCw, HelpCircle, Cpu, Sparkles, Layers, Trash2, Sliders, Crop, Droplets, Sun } from 'lucide-react';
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
  const [showAdvanced, setShowAdvanced] = useState(false);

  const hardwareConcurrency = typeof navigator !== 'undefined' ? (navigator.hardwareConcurrency || 4) : 4;
  const activeWorkers = Math.max(1, hardwareConcurrency - 1);

  const handleRenameTrigger = () => {
    applyBatchRename();
    setIsRenaming(true);
    setTimeout(() => setIsRenaming(false), 1500);
  };

  const doneImages = images.filter((img) => img.status === 'done' && img.result);

  return (
    <div className="p-4 space-y-4 text-zinc-300">
      {/* Header */}
      <div className="flex items-center gap-2 pb-3 border-b border-zinc-700/50">
        <div className="w-6 h-6 rounded bg-zinc-700 flex items-center justify-center">
          <Settings2 className="w-3 h-3 text-zinc-300" />
        </div>
        <div>
          <h2 className="text-xs font-semibold text-zinc-200">Configurações</h2>
          <p className="text-[9px] text-zinc-500">ImageFlow Engine v1.0</p>
        </div>
      </div>

      {/* Format Selector */}
      <div className="space-y-1.5">
        <label className="text-[9px] font-medium text-zinc-500 uppercase tracking-wider">Formato de saída</label>
        <div className="grid grid-cols-2 gap-1.5">
          {(['avif', 'webp'] as ImageFormat[]).map((fmt) => {
            const isActive = globalSettings.format === fmt;
            return (
              <button
                key={fmt}
                type="button"
                onClick={() => setGlobalSettings({ format: fmt })}
                className={`py-2 text-center text-xs font-medium rounded transition-all cursor-pointer ${
                  isActive
                    ? 'bg-zinc-300 text-zinc-900'
                    : 'bg-zinc-800 border border-zinc-700 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-300'
                }`}
              >
                {fmt.toUpperCase()}
              </button>
            );
          })}
        </div>
      </div>

      {/* Quality Slider */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5">
            <Sliders className="w-3 h-3 text-zinc-500" />
            <label className="text-[9px] font-medium text-zinc-500 uppercase tracking-wider">Qualidade</label>
          </div>
          <span className="text-[11px] font-mono text-zinc-300">{globalSettings.quality}%</span>
        </div>
        <input
          type="range"
          min="1"
          max="100"
          value={globalSettings.quality}
          onChange={(e) => setGlobalSettings({ quality: parseInt(e.target.value) })}
          className="w-full h-1.5 bg-zinc-800 rounded-full appearance-none cursor-pointer accent-zinc-300"
        />
        <div className="flex justify-between text-[8px] text-zinc-600">
          <span>Menor tamanho</span>
          <span>Melhor qualidade</span>
        </div>
      </div>

      {/* Width Presets */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5">
          <Crop className="w-3 h-3 text-zinc-500" />
          <label className="text-[9px] font-medium text-zinc-500 uppercase tracking-wider">Largura máxima</label>
        </div>
        <div className="flex gap-1">
          {[320, 640, 800, 1080, 1920].map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setGlobalSettings({ width: w })}
              className={`flex-1 py-1.5 rounded text-[9px] font-mono transition-all cursor-pointer ${
                globalSettings.width === w
                  ? 'bg-zinc-700 text-zinc-200'
                  : 'bg-zinc-800/50 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300'
              }`}
            >
              {w}
            </button>
          ))}
        </div>
        {/* Custom width input */}
        <div className="flex items-center gap-2">
          <input
            type="number"
            value={globalSettings.width}
            onChange={(e) => setGlobalSettings({ width: parseInt(e.target.value) || 1920 })}
            className="flex-1 px-2 py-1 rounded bg-zinc-800 border border-zinc-700 text-[10px] text-zinc-300 focus:outline-none focus:border-zinc-500"
            placeholder="Custom width"
          />
          <span className="text-[9px] text-zinc-600">px</span>
        </div>
      </div>

      {/* Fit Mode */}
      <div className="space-y-1.5">
        <label className="text-[9px] font-medium text-zinc-500 uppercase tracking-wider">Ajuste</label>
        <div className="grid grid-cols-3 gap-1">
          {(['inside', 'cover', 'contain'] as FitMode[]).map((mode) => (
            <button
              key={mode}
              type="button"
              onClick={() => setGlobalSettings({ fit: mode })}
              className={`py-1.5 rounded text-[9px] font-medium transition-all cursor-pointer ${
                globalSettings.fit === mode
                  ? 'bg-zinc-700 text-zinc-200'
                  : 'bg-zinc-800/50 text-zinc-500 hover:bg-zinc-800 hover:text-zinc-300'
              }`}
            >
              {mode === 'inside' ? 'Ajustar' : mode === 'cover' ? 'Cobrir' : 'Conter'}
            </button>
          ))}
        </div>
      </div>

      {/* Advanced Toggles */}
      <div className="space-y-2 pt-3 border-t border-zinc-700/50">
        <button
          onClick={() => setShowAdvanced(!showAdvanced)}
          className="flex items-center gap-1.5 text-[10px] text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
        >
          <Sliders className="w-3 h-3" />
          {showAdvanced ? 'Ocultar' : 'Mostrar'} opções avançadas
        </button>

        {showAdvanced && (
          <div className="space-y-2.5 animate-fade-in">
            {/* Sharpen */}
            <label className="flex items-center justify-between text-[10px] text-zinc-400 cursor-pointer group">
              <span className="flex items-center gap-1.5">
                <Sun className="w-3 h-3 text-zinc-500" />
                Super nitidez
              </span>
              <div 
                onClick={() => setGlobalSettings({ sharpen: !globalSettings.sharpen })}
                className={`w-6 h-3 rounded-full relative transition-colors cursor-pointer ${
                  globalSettings.sharpen ? 'bg-zinc-400' : 'bg-zinc-700'
                }`}
              >
                <div className={`absolute top-0.5 w-2 h-2 bg-white rounded-full transition-all ${
                  globalSettings.sharpen ? 'right-0.5' : 'left-0.5'
                }`} />
              </div>
            </label>

            {/* Adaptive Compression */}
            <label className="flex items-center justify-between text-[10px] text-zinc-400 cursor-pointer group">
              <span className="flex items-center gap-1.5">
                <Sparkles className="w-3 h-3 text-zinc-500" />
                Compressão adaptativa
              </span>
              <div 
                onClick={() => setGlobalSettings({ adaptive: !globalSettings.adaptive })}
                className={`w-6 h-3 rounded-full relative transition-colors cursor-pointer ${
                  globalSettings.adaptive ? 'bg-zinc-400' : 'bg-zinc-700'
                }`}
              >
                <div className={`absolute top-0.5 w-2 h-2 bg-white rounded-full transition-all ${
                  globalSettings.adaptive ? 'right-0.5' : 'left-0.5'
                }`} />
              </div>
            </label>

            {/* Remove Metadata */}
            <label className="flex items-center justify-between text-[10px] text-zinc-400 cursor-pointer group">
              <span className="flex items-center gap-1.5">
                <Layers className="w-3 h-3 text-zinc-500" />
                Remover metadados
              </span>
              <div 
                onClick={() => setGlobalSettings({ removeMetadata: !globalSettings.removeMetadata })}
                className={`w-6 h-3 rounded-full relative transition-colors cursor-pointer ${
                  globalSettings.removeMetadata ? 'bg-zinc-400' : 'bg-zinc-700'
                }`}
              >
                <div className={`absolute top-0.5 w-2 h-2 bg-white rounded-full transition-all ${
                  globalSettings.removeMetadata ? 'right-0.5' : 'left-0.5'
                }`} />
              </div>
            </label>
          </div>
        )}
      </div>

      {/* Batch Rename */}
      <div className="pt-3 border-t border-zinc-700/50">
        <div className="flex items-center justify-between mb-1.5">
          <label className="text-[9px] font-medium text-zinc-500 uppercase tracking-wider">Renomear em lote</label>
          <button
            onClick={() => setShowHelp(!showHelp)}
            className="text-zinc-500 hover:text-zinc-300 transition-colors cursor-pointer"
          >
            <HelpCircle className="w-2.5 h-2.5" />
          </button>
        </div>

        {showHelp && (
          <div className="p-2 rounded bg-zinc-800 border border-zinc-700 text-[9px] text-zinc-500 mb-1.5 space-y-0.5">
            <p><span className="text-zinc-300">[name]</span> - Nome original</p>
            <p><span className="text-zinc-300">[width]</span> - Largura</p>
            <p><span className="text-zinc-300">[format]</span> - Formato</p>
          </div>
        )}

        <div className="flex gap-1.5">
          <input
            type="text"
            value={batchRenamePattern}
            onChange={(e) => setBatchRenamePattern(e.target.value)}
            placeholder="ex: otim-[name]"
            className="flex-1 px-2 py-1.5 rounded bg-zinc-800 border border-zinc-700 text-[10px] text-zinc-300 focus:outline-none focus:border-zinc-500"
          />
          <button
            onClick={handleRenameTrigger}
            className={`px-2.5 py-1.5 rounded text-[9px] font-medium transition-all cursor-pointer ${
              isRenaming
                ? 'bg-emerald-500/20 text-emerald-400'
                : 'bg-zinc-800 border border-zinc-700 text-zinc-400 hover:bg-zinc-700'
            }`}
          >
            {isRenaming ? 'Feito!' : 'OK'}
          </button>
        </div>
      </div>

      {/* Actions */}
      <div className="pt-3 border-t border-zinc-700/50 space-y-1.5">
        {/* Aplicar a todas */}
        <button
          onClick={applyGlobalToAll}
          disabled={images.length === 0}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded bg-zinc-800 border border-zinc-700 text-zinc-400 hover:bg-zinc-700 hover:text-zinc-200 text-[10px] font-medium transition-all disabled:opacity-40 cursor-pointer"
        >
          <RefreshCw className="w-3 h-3" />
          Aplicar a todas
        </button>

        {/* Limpar */}
        <button
          onClick={clearAll}
          disabled={images.length === 0}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded border border-zinc-700 text-zinc-500 hover:text-red-400 hover:border-red-800 text-[10px] font-medium transition-all disabled:opacity-40 cursor-pointer"
        >
          <Trash2 className="w-3 h-3" />
          Limpar tudo
        </button>

        {/* Workers info */}
        <div className="px-3 py-2 rounded bg-zinc-800/50 border border-zinc-700/50">
          <div className="flex items-center gap-1.5 mb-1.5">
            <Cpu className="w-2.5 h-2.5 text-zinc-500" />
            <span className="text-[9px] text-zinc-500">Workers: {activeWorkers}</span>
          </div>
          <div className="flex gap-0.5">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="flex-1 h-1.5 rounded-sm bg-zinc-700 overflow-hidden">
                <div
                  className={`h-full bg-zinc-400 transition-all duration-1000 ${
                    i < activeWorkers ? 'w-full' : 'w-0'
                  }`}
                />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Download ZIP */}
      {doneImages.length > 0 && (
        <div className="pt-2">
          <JSZipLoader />
        </div>
      )}
    </div>
  );
};