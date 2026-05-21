import React, { useRef, useState, useEffect } from 'react';
import { useImageStore } from '../store/ImageStoreContext';
import { Upload, Image as ImageIcon, FolderOpen, Clipboard } from 'lucide-react';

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

  const onButtonClick = () => fileInputRef.current?.click();
  const onFolderClick = () => folderInputRef.current?.click();

  return (
    <div className="w-full">
      <div
        onDragEnter={handleDrag}
        onDragOver={handleDrag}
        onDragLeave={handleDrag}
        onDrop={handleDrop}
        onClick={onButtonClick}
        className={`relative flex flex-col items-center justify-center border-2 border-dashed rounded-2xl p-10 cursor-pointer transition-all duration-300 ${
          isDragActive
            ? 'border-indigo-500 bg-indigo-500/5 scale-[1.01]'
            : 'border-zinc-800/50 bg-zinc-900/20 hover:border-zinc-700/50 hover:bg-zinc-900/30'
        }`}
      >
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
          {...({} as any)}
        />

        <div className="mb-5">
          <div className="w-14 h-14 rounded-xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center mx-auto">
            <Upload className="w-6 h-6 text-indigo-400" />
          </div>
        </div>

        <h3 className="text-base font-semibold text-zinc-100 mb-2">
          Arraste imagens aqui
        </h3>
        
        <p className="text-xs text-zinc-500 mb-6 text-center max-w-sm">
          Solte seus arquivos ou clique para selecionar. Suporta 
          <span className="text-indigo-400 font-medium"> AVIF</span>, 
          <span className="text-indigo-400 font-medium ml-1">WebP</span>, 
          <span className="text-indigo-400 font-medium ml-1">JPEG</span> e 
          <span className="text-indigo-400 font-medium ml-1">PNG</span>.
        </p>

        <div className="flex items-center gap-3" onClick={(e) => e.stopPropagation()}>
          <button
            type="button"
            onClick={onButtonClick}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-500 hover:bg-indigo-400 text-white text-xs font-medium transition-all active:scale-95 cursor-pointer"
          >
            <ImageIcon className="w-3.5 h-3.5" />
            Selecionar arquivos
          </button>
          
          <button
            type="button"
            onClick={onFolderClick}
            className="flex items-center gap-2 px-4 py-2 rounded-lg border border-zinc-800 text-zinc-400 hover:text-zinc-200 hover:border-zinc-700 text-xs font-medium transition-all active:scale-95 cursor-pointer"
          >
            <FolderOpen className="w-3.5 h-3.5" />
            Pasta
          </button>
        </div>

        <div className="mt-6 flex items-center gap-2 text-[10px] text-zinc-600">
          <Clipboard className="w-3 h-3" />
          <span>Ou cole do clipboard (Ctrl+V)</span>
        </div>

        {isClipped && (
          <div className="absolute inset-x-0 top-4 text-center animate-fade-in">
            <span className="px-3 py-1 rounded-full bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 text-xs font-medium">
              Imagem colada com sucesso ✨
            </span>
          </div>
        )}
      </div>
    </div>
  );
};