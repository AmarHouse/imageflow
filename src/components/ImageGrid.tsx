import React, { useState, useMemo } from 'react';
import { useImageStore } from '../store/ImageStoreContext';
import { ImageCard } from './ImageCard';
import { Sparkles, Trash2, Search, Layers } from 'lucide-react';

export const ImageGrid: React.FC = () => {
  const { images, optimizeAll, clearAll, isProcessingAll } = useImageStore();
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'done'>('all');
  const [categoryFilter, setCategoryFilter] = useState<'all' | 'photo' | 'ui' | 'logo'>('all');

  // Virtual pagination count to avoid layout rendering overload
  const [visibleCount, setVisibleCount] = useState(24);

  const filteredImages = useMemo(() => {
    return images.filter((img) => {
      const matchSearch = img.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          img.settings.customName.toLowerCase().includes(searchTerm.toLowerCase());
      const matchStatus = statusFilter === 'all' || 
                          (statusFilter === 'pending' && img.status !== 'done') || 
                          (statusFilter === 'done' && img.status === 'done');
      const matchCategory = categoryFilter === 'all' || img.category === categoryFilter;

      return matchSearch && matchStatus && matchCategory;
    });
  }, [images, searchTerm, statusFilter, categoryFilter]);

  // Display only chunked items for max rendering speed
  const visibleImages = useMemo(() => {
    return filteredImages.slice(0, visibleCount);
  }, [filteredImages, visibleCount]);

  const loadMore = () => {
    setVisibleCount((prev) => prev + 24);
  };

  if (images.length === 0) return null;

  return (
    <div id="image-grid-section" className="w-full space-y-6 pt-2">
      {/* Control Actions / Filter Menu Header bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-zinc-950/40 border border-zinc-800/40 backdrop-blur-xl">
        
        {/* Left Search input and category filter */}
        <div className="flex flex-wrap items-center gap-2.5 flex-1">
          <div className="relative">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-zinc-500" />
            <input
              type="text"
              placeholder="Filter batch..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9 pr-4 py-2 w-52 md:w-60 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-200 placeholder-zinc-500 focus:outline-none focus:border-indigo-500/50 font-sans"
            />
          </div>

          {/* Quick Status Tab Selectors */}
          <div className="flex items-center rounded-xl bg-zinc-950 border border-zinc-800/80 p-1">
            <button
              onClick={() => setStatusFilter('all')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-sans font-semibold transition-all cursor-pointer ${
                statusFilter === 'all' 
                  ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30' 
                  : 'text-zinc-450 hover:text-zinc-300 border border-transparent'
              }`}
            >
              All ({images.length})
            </button>
            <button
              onClick={() => setStatusFilter('pending')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-sans font-semibold transition-all cursor-pointer ${
                statusFilter === 'pending' 
                  ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30' 
                  : 'text-zinc-450 hover:text-zinc-300 border border-transparent'
              }`}
            >
              Pending ({images.filter((i) => i.status !== 'done').length})
            </button>
            <button
              onClick={() => setStatusFilter('done')}
              className={`px-3 py-1.5 rounded-lg text-[11px] font-sans font-semibold transition-all cursor-pointer ${
                statusFilter === 'done' 
                  ? 'bg-indigo-600/20 text-indigo-400 border border-indigo-500/30' 
                  : 'text-zinc-450 hover:text-zinc-300 border border-transparent'
              }`}
            >
              Optimized ({images.filter((i) => i.status === 'done').length})
            </button>
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as any)}
            className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-xs text-zinc-450 hover:text-zinc-300 focus:outline-none cursor-pointer"
          >
            <option value="all">📁 All Categories</option>
            <option value="photo">📷 Photos</option>
            <option value="ui">🖥️ Screens/UI</option>
            <option value="logo">🎨 Logo/Illustrations</option>
          </select>
        </div>

        {/* Bulk action buttons */}
        <div className="flex items-center gap-2">
          {/* Clear Button */}
          <button
            onClick={clearAll}
            className="flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-zinc-800 hover:border-red-950 hover:bg-red-950/20 text-zinc-400 hover:text-red-400 font-sans font-semibold text-xs transition-all active:scale-95 cursor-pointer"
            title="Clear Queue"
          >
            <Trash2 className="w-3.5 h-3.5" />
            Clear Queue
          </button>

          {/* Bulk processing actions */}
          <button
            onClick={optimizeAll}
            disabled={isProcessingAll}
            className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-indigo-700 hover:from-indigo-500 hover:to-indigo-600 text-white font-sans font-bold text-xs transition-all tracking-wide shadow-[0_10px_20px_rgba(79,70,229,0.3)] hover:scale-[1.01] active:scale-[0.98] disabled:opacity-50 cursor-pointer"
          >
            {isProcessingAll ? (
              <>
                <svg className="animate-spin -ml-1 mr-1.5 h-3.5 w-3.5 text-white" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                </svg>
                Optimizing Batch...
              </>
            ) : (
              <>
                <Sparkles className="w-3.5 h-3.5" />
                Optimize Batch
              </>
            )}
          </button>
        </div>

      </div>

      {/* Grid items */}
      {filteredImages.length === 0 ? (
        <div className="text-center py-16 rounded-3xl border border-zinc-800 bg-zinc-950/20">
          <Layers className="w-8 h-8 text-zinc-650 mx-auto mb-3" />
          <p className="text-sm font-sans font-medium text-zinc-450">No images match specified filters</p>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 md:gap-5">
            {visibleImages.map((img) => (
              <ImageCard key={img.id} image={img} />
            ))}
          </div>

          {/* Lazy loader */}
          {filteredImages.length > visibleCount && (
            <div className="text-center pt-2">
              <button
                onClick={loadMore}
                className="px-6 py-2.5 rounded-xl bg-zinc-950 border border-zinc-805 text-zinc-350 font-sans font-medium text-xs hover:bg-zinc-900 active:scale-95 transition-all cursor-pointer"
              >
                Load More ({filteredImages.length - visibleCount} hidden)
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
