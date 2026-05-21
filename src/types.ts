export type ImageFormat = 'avif' | 'webp' | 'jpeg' | 'png';
export type FitMode = 'contain' | 'cover' | 'inside';
export type PresetType = 'instagram' | 'hero' | 'thumbnail' | 'ecommerce' | 'blog' | 'custom';
export type ContentCategory = 'photo' | 'ui' | 'logo' | 'unknown';

export interface ImageSettings {
  targetWidth: number;
  targetHeight: number;
  fit: FitMode;
  format: ImageFormat;
  quality: number;
  adaptiveCompression: boolean;
  removeMetadata: boolean;
  sharpen: boolean;
  blur: number;
  grayscale: boolean;
  contrast: number;
  brightness: number;
  saturation: number;
  flipHorizontal: boolean;
  flipVertical: boolean;
  rotateDegree: number;
  customName: string;
  watermarkText?: string;
  watermarkFont?: string;
  watermarkSize?: number;
  watermarkColor?: string;
  watermarkOpacity?: number;
}

export type CompressionStatus = 'pending' | 'processing' | 'done' | 'failed';

export interface VariantResult {
  width: number;
  height: number;
  size: number;
  url: string;
  format: ImageFormat;
}

export interface ProcessingResult {
  size: number;
  width: number;
  height: number;
  reduction: number;
  url: string;
  format: ImageFormat;
  duration: number;
  variants?: { [key: string]: VariantResult };
}

export interface ImageItem {
  id: string;
  file: File;
  name: string;
  originalSize: number;
  originalWidth: number;
  originalHeight: number;
  aspectRatio: number;
  aspectRatioString: string;
  originalUrl: string;
  category: ContentCategory;
  settings: ImageSettings;
  status: CompressionStatus;
  progress: number;
  error?: string;
  result?: ProcessingResult;
}

export const PRESETS: Record<PresetType, {
  name: string;
  description: string;
  width: number;
  format: ImageFormat;
  quality: number;
  fit: FitMode;
  sharpen: boolean;
}> = {
  instagram: {
    name: 'Instagram Post',
    description: 'Perfect 1080px square post optimization.',
    width: 1080,
    format: 'avif',
    quality: 80,
    fit: 'cover',
    sharpen: true,
  },
  hero: {
    name: 'Hero Banner',
    description: 'High-quality wide landscape banner sizing.',
    width: 1920,
    format: 'avif',
    quality: 82,
    fit: 'inside',
    sharpen: false,
  },
  thumbnail: {
    name: 'Thumbnail',
    description: 'Highly compressed small preview image.',
    width: 320,
    format: 'avif',
    quality: 70,
    fit: 'cover',
    sharpen: true,
  },
  ecommerce: {
    name: 'E-commerce Product',
    description: 'Clear, crispy medium sizing with subtle sharpening.',
    width: 800,
    format: 'avif',
    quality: 85,
    fit: 'contain',
    sharpen: true,
  },
  blog: {
    name: 'Blog Inline Graphic',
    description: 'Balanced wide-column readability size.',
    width: 1200,
    format: 'avif',
    quality: 75,
    fit: 'inside',
    sharpen: false,
  },
  custom: {
    name: 'Custom Configuration',
    description: 'Manually specify your output settings.',
    width: 1920,
    format: 'avif',
    quality: 80,
    fit: 'inside',
    sharpen: false,
  },
};