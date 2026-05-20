import React, { useRef, useState, useEffect } from 'react';
import { useImageStore } from '../store/ImageStoreContext';
import { UploadCloud, Clipboard, FolderOpen } from 'lucide-react';

export const UploadZone: React.FC = () => {
  const { addImages } = useImageStore();
  const [isDragActive, setIsDragActive] = useState(false);
  const [isClipped, setIsClipped] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const folderInputRef = useRef<HTMLInputElement>(null);

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setIsDragActive(true);
    } else if (e.type === 'dragleave') {
      setIsDragActive(false);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragActive(false);

    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await addImages(e.dataTransfer.files);
    }
  };

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    e.preventDefault();
    if (e.target.files && e.target.files.length > 0) {
      await addImages(e.target.files);
    }
  };

  // Listens to clipboard paste
  useEffect(() => {
    const handlePaste = async (e: ClipboardEvent) => {
      if (!e.clipboardData) return;
      const files: File[] = [];
      const items = e.clipboardData.items;
      
      for (let i = 0; i < items.length; i++) {
        if (items[i].type.indexOf('image') !== -1) {
          const file = items[i].getAsFile();
          if (file) files.push(file);
        }
      }

      if (files.length > 0) {
        setIsClipped(true);
        await addImages(files);
        setTimeout(() => setIsClipped(false), 2000);
      }
    };

    window.addEventListener('paste', handlePaste);
    return () => window.removeEventListener('paste', handlePaste);
  }, [addImages]);

  const onButtonClick = () => {
    fileInputRef.current?.click();
  };

  const onFolderClick = () => {
    folderInputRef.current?.click();
  };

  return (
    <div className="w-full">
      <div
        id="upload-dropzone"
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        className={`relative group flex flex-col items-center justify-center border border-dashed rounded-3xl p-10 md:p-14 text-center cursor-pointer transition-all duration-300 ${
          isDragActive
            ? 'border-indigo-500 bg-zinc-900/30 scale-[1.01] shadow-[0_0_30px_rgba(79,70,229,0.15)]'
            : 'border-zinc-800 bg-zinc-900/10 hover:border-indigo-500/50 hover:bg-zinc-900/20'
        }`}
        onClick={onButtonClick}
      >
        <div className="absolute top-4 right-4 flex items-center gap-1.5 px-3 py-1 rounded-md bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-[10px] font-mono font-bold uppercase tracking-wider pointer-events-none">
          100% Client-Side
        </div>

        {/* Hidden File Inputs */}
        <input
          ref={fileInputRef}
          type="file"
          className="hidden"
          multiple
          accept="image/png, image/jpeg, image/jpg, image/webp, image/avif, image/tiff"
          onChange={handleChange}
        />
        <input
          ref={folderInputRef}
          type="file"
          className="hidden"
          webkitdirectory=""
          directory=""
          multiple
          onChange={handleChange}
          {...({} as any)} // bypass TypeScript non-standard attributes
        />

        <div className="relative mb-6">
          <div className="absolute -inset-2 bg-gradient-to-r from-indigo-500/20 to-purple-500/20 rounded-full blur-xl group-hover:opacity-100 opacity-60 transition-opacity" />
          <div className="relative flex items-center justify-center w-16 h-16 bg-indigo-600 rounded-xl shadow-[0_0_20px_rgba(79,70,229,0.4)] text-white group-hover:scale-105 transition-all duration-300">
            <UploadCloud className="w-8 h-8" />
          </div>
        </div>

        <h3 className="text-xl font-sans font-bold text-zinc-100 mb-2 tracking-tight">
          Drag and drop your images here
        </h3>
        
        <p className="text-xs text-zinc-400 max-w-md mb-6 leading-relaxed">
          Squeeze out maximum savings without compromising fidelity. Drag single files, selection, or directories. Supports <span className="font-mono text-indigo-400 font-semibold">AVIF</span>, 
          <span className="font-mono text-indigo-400 font-semibold ml-1">WebP</span>, and <span className="font-mono text-indigo-400 font-semibold ml-1">JPEG/PNG</span>.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3" onClick={(e) => e.stopPropagation()}>
          <button
            id="select-file-btn"
            type="button"
            onClick={onButtonClick}
            className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-400 hover:bg-indigo-500 font-sans font-bold text-xs text-zinc-950 hover:text-white transition-all shadow-[0_4px_12px_rgba(129,140,248,0.25)] active:scale-95 cursor-pointer"
          >
            Choose files
          </button>
          
          <button
            id="select-folder-btn"
            type="button"
            onClick={onFolderClick}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-zinc-950 hover:bg-zinc-900/60 border border-zinc-800 text-zinc-300 font-sans font-medium text-xs active:scale-95 transition-all cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5 text-zinc-400" />
            Upload folder
          </button>
        </div>

        <div className="mt-8 flex items-center gap-4 justify-center text-[10px] font-mono text-zinc-500">
          <div className="flex items-center gap-1.5 font-medium">
            <Clipboard className="w-3.5 h-3.5 text-zinc-500" />
            <span>Paste directly from clipboard (Ctrl+V)</span>
          </div>
        </div>

        {isClipped && (
          <div className="absolute inset-x-0 bottom-4 text-center animate-bounce">
            <span className="px-3 py-1 rounded bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 text-xs font-mono">
              Clipboard image detected and added! ✨
            </span>
          </div>
        )}
      </div>
    </div>
  );
};
