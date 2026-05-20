import React, { useState } from 'react';
import { useImageStore } from '../store/ImageStoreContext';
import { Download, Loader, FolderArchive, ArrowUpRight } from 'lucide-react';
import { getOutputFilename } from '../utils/imageProcess';
import JSZip from 'jszip';

interface JSZipLoaderProps {
  className?: string;
}

export const JSZipLoader: React.FC<JSZipLoaderProps> = ({ className = '' }) => {
  const { images } = useImageStore();
  const [zipProgress, setZipProgress] = useState<string | null>(null);

  const doneImages = images.filter((img) => img.status === 'done' && img.result);

  const triggerZipDownload = async () => {
    if (doneImages.length === 0) return;
    setZipProgress('Compiling images into ZIP archive...');

    const zip = new JSZip();
    const mainFolder = zip.folder('optimized');

    try {
      let index = 0;
      for (const img of doneImages) {
        index++;
        const finalFilename = getOutputFilename(img.name, img.settings.customName, img.result!.format);
        setZipProgress(`Packing image ${index}/${doneImages.length}: ${finalFilename}`);

        // Fetch optimized single blob URL
        const blobRes = await fetch(img.result!.url);
        const blob = await blobRes.blob();
        
        // Add single main optimized file
        mainFolder?.file(finalFilename, blob);

        // Add additional variants if generated
        if (img.result?.variants) {
          const variantsFolder = mainFolder?.folder(`${finalFilename.replace(/\.[^/.]+$/, '')}-variants`);
          for (const [key, variantVal] of Object.entries(img.result.variants)) {
            const variant = variantVal as any;
            const varBlobRes = await fetch(variant.url);
            const varBlob = await varBlobRes.blob();
            
            const variantFileName = `${finalFilename.replace(/\.[^/.]+$/, '')}-${key}.${variant.format}`;
            variantsFolder?.file(variantFileName, varBlob);
          }
        }
      }

      setZipProgress('Generating ZIP file structure...');
      const content = await zip.generateAsync({ type: 'blob' });

      // trigger download
      const zipDownloadUrl = globalThis.URL.createObjectURL(content);
      const tempLink = document.createElement('a');
      tempLink.href = zipDownloadUrl;
      tempLink.download = `imageflow-batch-optimized-${new Date().toISOString().split('T')[0]}.zip`;
      document.body.appendChild(tempLink);
      tempLink.click();
      document.body.removeChild(tempLink);
      globalThis.URL.revokeObjectURL(zipDownloadUrl);

      setZipProgress(null);
    } catch (err) {
      console.error('Failed to create ZIP package', err);
      setZipProgress('Compression structure compilation failed');
      setTimeout(() => setZipProgress(null), 3500);
    }
  };

  if (doneImages.length === 0) {
    return (
      <button
        disabled
        className={`w-full flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-neutral-900 border border-neutral-850 text-neutral-500 font-sans font-bold text-xs cursor-not-allowed uppercase tracking-wider ${className}`}
      >
        <FolderArchive className="w-4 h-4" />
        No Optimized Files
      </button>
    );
  }

  return (
    <div className={`w-full space-y-2 ${className}`}>
      <button
        onClick={triggerZipDownload}
        className="w-full relative group overflow-hidden flex items-center justify-center gap-2 px-5 py-3 rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-neutral-950 font-sans font-bold text-xs uppercase tracking-wider shadow-lg transition-all duration-300 active:scale-[0.98]"
      >
        {zipProgress ? (
          <>
            <Loader className="w-4 h-4 animate-spin text-neutral-900" />
            <span className="truncate">{zipProgress}</span>
          </>
        ) : (
          <>
            <FolderArchive className="w-4 h-4 text-neutral-950" />
            Download ZIP Archive ({doneImages.length} files)
          </>
        )}
      </button>

      {!zipProgress && (
        <div className="flex items-center justify-center gap-1.5 text-[10px] font-mono text-neutral-500 text-center uppercase tracking-wide">
          <span>Processed folder contents ready</span>
          <ArrowUpRight className="w-3 h-3 text-emerald-500" />
        </div>
      )}
    </div>
  );
};