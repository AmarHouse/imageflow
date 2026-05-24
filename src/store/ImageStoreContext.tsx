import React, { createContext, useContext, useState, useCallback } from 'react';
import { ImageItem, ImageFormat, FitMode, PresetType, PRESETS } from '../types';
import { fileToImage, autoDetectContentType, optimizeSingleImage, generateVariants } from '../utils/imageProcess';

interface GlobalSettings {
  width: number;
  format: ImageFormat;
  quality: number;
  fit: FitMode;
  adaptive: boolean;
  sharpen: boolean;
  blur: number;
  grayscale: boolean;
  contrast: number;
  brightness: number;
  saturation: number;
  flipHorizontal: boolean;
  flipVertical: boolean;
  rotateDegree: number;
  removeMetadata: boolean;
  generateVariants: boolean;
}

interface ImageStoreContextType {
  images: ImageItem[];
  globalSettings: GlobalSettings;
  selectedPreset: PresetType;
  activePreviewId: string | null;
  batchRenamePattern: string;
  isProcessingAll: boolean;
  addImages: (files: File[] | FileList) => Promise<void>;
  removeImage: (id: string) => void;
  updateImageSettings: (id: string, settings: Partial<ImageItem['settings']>) => void;
  clearAll: () => void;
  optimizeImage: (id: string) => Promise<void>;
  optimizeAll: () => Promise<void>;
  setGlobalSettings: (settings: Partial<GlobalSettings>) => void;
  applyGlobalToAll: () => void;
  applySettingsToAll: (id: string) => void;
  setActivePreviewId: (id: string | null) => void;
  setBatchRenamePattern: (pattern: string) => void;
  applyBatchRename: () => void;
  setSelectedPreset: (preset: PresetType) => void;
}

const ImageStoreContext = createContext<ImageStoreContextType | undefined>(undefined);

export const useImageStore = () => {
  const context = useContext(ImageStoreContext);
  if (!context) throw new Error('useImageStore must be used within an ImageStoreProvider');
  return context;
};

export const ImageStoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [images, setImages] = useState<ImageItem[]>([]);
  const [activePreviewId, setActivePreviewId] = useState<string | null>(null);
  const [batchRenamePattern, setBatchRenamePattern] = useState<string>('optim-[name]');
  const [isProcessingAll, setIsProcessingAll] = useState<boolean>(false);
  const [selectedPreset, setSelectedPresetState] = useState<PresetType>('custom');

  const [globalSettings, setGlobalSettingsState] = useState<GlobalSettings>({
    width: 1200,
    format: 'avif',
    quality: 80,
    fit: 'inside',
    adaptive: true,
    sharpen: true, // CORRIGIDO: Super nitidez ativado por padrão
    blur: 0,
    grayscale: false,
    contrast: 100,
    brightness: 100,
    saturation: 100,
    flipHorizontal: false,
    flipVertical: false,
    rotateDegree: 0,
    removeMetadata: true,
    generateVariants: false,
  });

  const setSelectedPreset = useCallback((preset: PresetType) => {
    setSelectedPresetState(preset);
    if (preset !== 'custom') {
      const presetData = PRESETS[preset];
      setGlobalSettingsState((prev) => ({
        ...prev,
        width: presetData.width,
        format: presetData.format,
        quality: presetData.quality,
        fit: presetData.fit,
        sharpen: presetData.sharpen,
      }));
    }
  }, []);

  const setGlobalSettings = useCallback((settings: Partial<GlobalSettings>) => {
    setGlobalSettingsState((prev) => {
      const updated = { ...prev, ...settings };
      setSelectedPresetState('custom');
      return updated;
    });

    setImages((prev) =>
      prev.map((img) => {
        const targetWidth = settings.width !== undefined
          ? (img.originalWidth > settings.width ? settings.width : img.originalWidth)
          : img.settings.targetWidth;
        const targetHeight = Math.round(targetWidth / img.aspectRatio);

        return {
          ...img,
          settings: {
            ...img.settings,
            targetWidth,
            targetHeight,
            format: settings.format ?? img.settings.format,
            quality: settings.quality ?? img.settings.quality,
            fit: settings.fit ?? img.settings.fit,
            adaptiveCompression: settings.adaptive !== undefined ? settings.adaptive : img.settings.adaptiveCompression,
            sharpen: settings.sharpen !== undefined ? settings.sharpen : img.settings.sharpen,
            blur: settings.blur !== undefined ? settings.blur : img.settings.blur,
            grayscale: settings.grayscale !== undefined ? settings.grayscale : img.settings.grayscale,
            contrast: settings.contrast !== undefined ? settings.contrast : img.settings.contrast,
            brightness: settings.brightness !== undefined ? settings.brightness : img.settings.brightness,
            saturation: settings.saturation !== undefined ? settings.saturation : img.settings.saturation,
            flipHorizontal: settings.flipHorizontal !== undefined ? settings.flipHorizontal : img.settings.flipHorizontal,
            flipVertical: settings.flipVertical !== undefined ? settings.flipVertical : img.settings.flipVertical,
            rotateDegree: settings.rotateDegree !== undefined ? settings.rotateDegree : img.settings.rotateDegree,
            removeMetadata: settings.removeMetadata !== undefined ? settings.removeMetadata : img.settings.removeMetadata,
          },
          status: 'pending',
        };
      })
    );
  }, []);

  const addImages = useCallback(async (files: File[] | FileList) => {
    const fileList = Array.from(files);
    const newItems: ImageItem[] = [];

    for (const file of fileList) {
      try {
        const img = await fileToImage(file);
        const ratio = img.naturalWidth / img.naturalHeight;
        
        let aspectString = `${img.naturalWidth}:${img.naturalHeight}`;
        const ratioTolerance = 0.05;
        if (Math.abs(ratio - 1) < ratioTolerance) aspectString = '1:1';
        else if (Math.abs(ratio - 16 / 9) < ratioTolerance) aspectString = '16:9';
        else if (Math.abs(ratio - 4 / 3) < ratioTolerance) aspectString = '4:3';
        else if (Math.abs(ratio - 3 / 2) < ratioTolerance) aspectString = '3:2';
        else if (Math.abs(ratio - 21 / 9) < ratioTolerance) aspectString = '21:9';

        const category = autoDetectContentType(img, file.name);

        const id = crypto.randomUUID();
        const item: ImageItem = {
          id,
          file,
          name: file.name,
          originalSize: file.size,
          originalWidth: img.naturalWidth,
          originalHeight: img.naturalHeight,
          aspectRatio: ratio,
          aspectRatioString: aspectString,
          originalUrl: URL.createObjectURL(file),
          category,
          settings: {
            targetWidth: img.naturalWidth > globalSettings.width ? globalSettings.width : img.naturalWidth,
            targetHeight: Math.round(
              (img.naturalWidth > globalSettings.width ? globalSettings.width : img.naturalWidth) / ratio
            ),
            fit: globalSettings.fit,
            format: globalSettings.format,
            quality: globalSettings.quality,
            adaptiveCompression: globalSettings.adaptive,
            removeMetadata: globalSettings.removeMetadata,
            sharpen: globalSettings.sharpen,
            blur: globalSettings.blur,
            grayscale: globalSettings.grayscale,
            contrast: globalSettings.contrast,
            brightness: globalSettings.brightness,
            saturation: globalSettings.saturation,
            flipHorizontal: globalSettings.flipHorizontal,
            flipVertical: globalSettings.flipVertical,
            rotateDegree: globalSettings.rotateDegree,
            customName: file.name,
            watermarkText: '',
            watermarkFont: 'Arial, sans-serif',
            watermarkSize: 24,
            watermarkColor: '#ffffff',
            watermarkOpacity: 0.85,
          },
          status: 'pending',
          progress: 0,
        };
        newItems.push(item);
      } catch (err) {
        console.error('Failed to parse file', file.name, err);
      }
    }

    setImages((prev) => [...prev, ...newItems]);
  }, [globalSettings]);

  const removeImage = useCallback((id: string) => {
    setImages((prev) => {
      const itemToDelete = prev.find((img) => img.id === id);
      if (itemToDelete) {
        if (itemToDelete.originalUrl) URL.revokeObjectURL(itemToDelete.originalUrl);
        if (itemToDelete.result?.url) URL.revokeObjectURL(itemToDelete.result.url);
        if (itemToDelete.result?.variants) {
          Object.values(itemToDelete.result.variants).forEach((v: any) => URL.revokeObjectURL(v.url));
        }
      }
      return prev.filter((img) => img.id !== id);
    });
  }, []);

  const updateImageSettings = useCallback((id: string, updatedSettings: Partial<ImageItem['settings']>) => {
    setImages((prev) =>
      prev.map((img) => {
        if (img.id !== id) return img;
        const newSettings = { ...img.settings, ...updatedSettings };
        
        if (updatedSettings.targetWidth && !updatedSettings.targetHeight) {
          newSettings.targetHeight = Math.round(updatedSettings.targetWidth / img.aspectRatio);
        }

        return {
          ...img,
          settings: newSettings,
          status: 'pending',
        };
      })
    );
  }, []);

  const clearAll = useCallback(() => {
    setImages((prev) => {
      prev.forEach((item) => {
        if (item.originalUrl) URL.revokeObjectURL(item.originalUrl);
        if (item.result?.url) URL.revokeObjectURL(item.result.url);
        if (item.result?.variants) {
          Object.values(item.result.variants).forEach((v: any) => URL.revokeObjectURL(v.url));
        }
      });
      return [];
    });
    setActivePreviewId(null);
  }, []);

  const applyGlobalToAll = useCallback(() => {
    setImages((prev) =>
      prev.map((img) => {
        const targetWidth = img.originalWidth > globalSettings.width ? globalSettings.width : img.originalWidth;
        const targetHeight = Math.round(targetWidth / img.aspectRatio);

        return {
          ...img,
          settings: {
            targetWidth,
            targetHeight,
            fit: globalSettings.fit,
            format: globalSettings.format,
            quality: globalSettings.quality,
            adaptiveCompression: globalSettings.adaptive,
            removeMetadata: globalSettings.removeMetadata,
            sharpen: globalSettings.sharpen,
            blur: globalSettings.blur,
            grayscale: globalSettings.grayscale,
            contrast: globalSettings.contrast,
            brightness: globalSettings.brightness,
            saturation: globalSettings.saturation,
            flipHorizontal: globalSettings.flipHorizontal,
            flipVertical: globalSettings.flipVertical,
            rotateDegree: globalSettings.rotateDegree,
            customName: img.settings.customName || img.name,
          },
          status: 'pending',
        };
      })
    );
  }, [globalSettings]);

  const applySettingsToAll = useCallback((id: string) => {
    setImages((prev) => {
      const sourceImage = prev.find((img) => img.id === id);
      if (!sourceImage) return prev;

      return prev.map((img) => {
        const targetWidth = sourceImage.settings.targetWidth > img.originalWidth 
          ? img.originalWidth 
          : sourceImage.settings.targetWidth;
        const targetHeight = Math.round(targetWidth / img.aspectRatio);

        return {
          ...img,
          settings: {
            ...img.settings,
            targetWidth,
            targetHeight,
            fit: sourceImage.settings.fit,
            format: sourceImage.settings.format,
            quality: sourceImage.settings.quality,
            adaptiveCompression: sourceImage.settings.adaptiveCompression,
            sharpen: sourceImage.settings.sharpen,
            blur: sourceImage.settings.blur,
            grayscale: sourceImage.settings.grayscale,
            contrast: sourceImage.settings.contrast,
            brightness: sourceImage.settings.brightness,
            saturation: sourceImage.settings.saturation,
            flipHorizontal: sourceImage.settings.flipHorizontal,
            flipVertical: sourceImage.settings.flipVertical,
            rotateDegree: sourceImage.settings.rotateDegree,
            removeMetadata: sourceImage.settings.removeMetadata,
            watermarkText: sourceImage.settings.watermarkText,
            watermarkFont: sourceImage.settings.watermarkFont,
            watermarkSize: sourceImage.settings.watermarkSize,
            watermarkColor: sourceImage.settings.watermarkColor,
            watermarkOpacity: sourceImage.settings.watermarkOpacity,
          },
          status: 'pending',
        };
      })
    });
  }, []);

  const optimizeImage = useCallback(async (id: string) => {
    const item = images.find((img) => img.id === id);
    if (!item) return;

    setImages((prev) =>
      prev.map((img) => (img.id === id ? { ...img, status: 'processing', progress: 5 } : img))
    );

    try {
      const htmlImg = await fileToImage(item.file);
      
      const result = await optimizeSingleImage(
        htmlImg,
        item.settings.format,
        item.settings.targetWidth,
        item.settings.targetHeight,
        item.settings.fit,
        item.settings.quality,
        item.settings.adaptiveCompression,
        item.settings.sharpen,
        item.settings.blur,
        item.settings.grayscale,
        item.settings.contrast,
        item.settings.brightness,
        item.settings.saturation,
        item.settings.removeMetadata,
        item.originalSize,
        (progress) => {
          setImages((prev) =>
            prev.map((img) => (img.id === id ? { ...img, progress } : img))
          );
        },
        item.settings.watermarkText,
        item.settings.watermarkFont,
        item.settings.watermarkSize,
        item.settings.watermarkColor,
        item.settings.watermarkOpacity,
        item.settings.flipHorizontal,
        item.settings.flipVertical,
        item.settings.rotateDegree
      );

      if (globalSettings.generateVariants) {
        const variants = await generateVariants(
          htmlImg,
          item.settings.format,
          item.settings.quality,
          item.settings.fit,
          [320, 640, 1280, 1920]
        );
        result.variants = variants;
      }

      setImages((prev) =>
        prev.map((img) =>
          img.id === id
            ? {
                ...img,
                status: 'done',
                progress: 100,
                result,
              }
            : img
        )
      );
    } catch (err: any) {
      console.error('Error during image processing', err);
      setImages((prev) =>
        prev.map((img) =>
          img.id === id
            ? {
                ...img,
                status: 'failed',
                error: err.message || 'Compression failed',
              }
            : img
        )
      );
    }
  }, [images, globalSettings.generateVariants]);

  const optimizeAll = useCallback(async () => {
    if (images.length === 0) return;
    setIsProcessingAll(true);

    const concurrency = Math.min(2, Math.max(1, (navigator.hardwareConcurrency || 4) - 1));
    
    const pendingImages = images.filter((img) => img.status !== 'done');
    const itemsToProcess = pendingImages.length > 0 ? pendingImages : images;

    setImages((prev) =>
      prev.map((img) => {
        const shouldReset = itemsToProcess.some((itm) => itm.id === img.id);
        return shouldReset ? { ...img, status: 'pending', progress: 0 } : img;
      })
    );

    const chunk = async (currentIndex: number) => {
      if (currentIndex >= itemsToProcess.length) return;
      const item = itemsToProcess[currentIndex];
      await optimizeImage(item.id);
      await chunk(currentIndex + concurrency);
    };

    const promises: Promise<void>[] = [];
    for (let i = 0; i < Math.min(concurrency, itemsToProcess.length); i++) {
      promises.push(chunk(i));
    }

    await Promise.all(promises);
    setIsProcessingAll(false);
  }, [images, optimizeImage]);

  const applyBatchRename = useCallback(() => {
    setImages((prev) =>
      prev.map((img, index) => {
        const ext = img.settings.format;
        const originalNameWithoutExt = img.name.replace(/\.[^/.]+$/, '');
        
        let newName = batchRenamePattern
          .replace('[name]', originalNameWithoutExt)
          .replace('[index]', (index + 1).toString())
          .replace('[width]', img.settings.targetWidth.toString())
          .replace('[format]', ext);

        if (!newName.endsWith(`.${ext}`)) {
          newName = `${newName}.${ext}`;
        }

        return {
          ...img,
          settings: {
            ...img.settings,
            customName: newName,
          },
        };
      })
    );
  }, [images, batchRenamePattern]);

  return (
    <ImageStoreContext.Provider
      value={{
        images,
        globalSettings,
        selectedPreset,
        activePreviewId,
        batchRenamePattern,
        isProcessingAll,
        addImages,
        removeImage,
        updateImageSettings,
        clearAll,
        optimizeImage,
        optimizeAll,
        setGlobalSettings,
        applyGlobalToAll,
        applySettingsToAll,
        setActivePreviewId,
        setBatchRenamePattern,
        applyBatchRename,
        setSelectedPreset,
      }}
    >
      {children}
    </ImageStoreContext.Provider>
  );
};