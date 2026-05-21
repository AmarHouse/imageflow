import React, { useState, useMemo } from 'react';
import { useImageStore } from '../store/ImageStoreContext';
import { ImageCard } from './ImageCard';
import { Search, Sparkles, Trash2, Layers } from 'lucide-react';

export const ImageGrid: React.FC = () => {
  const { images, optimizeAll, clearAll, isProcessingAll } = useImageStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'done'>('all');

  const filteredImages = useMemo(() => {
    return images.filter((img) => {
      const matchSearch = img.name.toLowerCase().includes(searchTerm.toLowerCase());
      const matchStatus = statusFilter === 'all' || 
                          (statusFilter === 'pending' && img.status !== 'done') || 
                          (statusFilter === 'done' && img.status === 'done');
      return matchSearch && matchStatus;
    });
  }, [images, searchTerm, statusFilter]);

  if (images.length === 0) return null;

  return (
    <div className="w-full space-y-4">
      {/* Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-xl bg-zinc-900/30 border border-zinc-800/20">
        <div className="flex items-center gap-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-zinc-500" />
            <input
              type="text"
              placeholder="Filtrar..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 w-48 rounded-lg bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-indigo-500/50"
            />
          </div>

          <div className="flex rounded-lg bg-zinc-950 border border-zinc-800/50 p-0.5">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                statusFilter === 'all' 
                  ? 'bg-zinc-800 text-zinc-100' 
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Todos ({images.length})
            </button>
            <button
              onClick={() => setStatusFilter('pending')}
              className={`px-3 py-1.5 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                statusFilter === 'pending' 
                  ? 'bg-zinc-800 text-zinc-100' 
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Pendentes ({images.filter((i) => i.status !== 'done').length})
            </button>
            <button
              onClick={() => setStatusFilter('done')}
              className={`px-3 py-1.5 rounded-md text-[11px] font-medium transition-all cursor-pointer ${
                statusFilter === 'done' 
                  ? 'bg-zinc-800 text-zinc-100' 
                  : 'text-zinc-500 hover:text-zinc-300'
              }`}
            >
              Otimizados ({images.filter((i) => i.status === 'done').length})
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={clearAll}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-800 hover:border-red-900/50 hover:bg-red-950/20 text-zinc-400 hover:text-red-400 text-[11px] font-medium transition-all active:scale-95 cursor-pointer"
          >
            <Trash2 className="w-3 h-3" />
            Limpar
          </button>

          <button
            onClick={optimizeAll}
            disabled={isProcessingAll}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-[11px] font-medium transition-all active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {isProcessingAll ? (
              <>
                <svg className="animate-spin w-3 h-3" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Otimizando...
              </>
            ) : (
              <>
                <Sparkles className="w-3 h-3" />
                Otimizar tudo
              </>
            )}
          </button>
        </div>
      </div>

      {/* Grid */}
      {filteredImages.length === 0 ? (
        <div className="text-center py-16 rounded-xl border border-zinc-800/20 bg-zinc-900/10">
          <Layers className="w-8 h-8 text-zinc-700 mx-auto mb-3" />
          <p className="text-sm text-zinc-500">Nenhuma imagem encontrada</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredImages.map((img) => (
            <ImageCard key={img.id} image={img} />
          ))}
        </div>
      )}
    </div>
  );
};