import { ImageFormat, FitMode, ProcessingResult, VariantResult } from '../types';
import { blobToImage, resizeCanvas, applySharpen, canvasToBlob, fetchWithRetry } from './imageHelpers';

/**
 * Converte canvas para Blob com fallbacks inteligentes por formato.
 */
async function canvasToBlobWithFallback(
  canvas: HTMLCanvasElement,
  format: ImageFormat,
  quality: number
): Promise<{ blob: Blob; actualFormat: ImageFormat }> {
  // Para formatos não suportados nativamente, usa fallback
  if (format === 'avif' || format === 'webp' || format === 'jpeg') {
    try {
      const blob = await new Promise<Blob | null>((resolve) => {
        const mime = `image/${format}`;
        canvas.toBlob((b) => resolve(b), mime, quality / 100);
      });
      if (blob) {
        return { blob, actualFormat: format };
      }
    } catch {
      // Fall through to canvasToBlob
    }
  }
  
  const blob = await canvasToBlob(canvas, format, quality);
  return { blob, actualFormat: format };
}

/**
 * Main function to execute image processing with all available controls.
 */
export async function optimizeSingleImage(
  img: HTMLImageElement,
  format: ImageFormat,
  targetWidth: number,
  targetHeight: number,
  fit: FitMode,
  quality: number,
  adaptive: boolean,
  sharpen: boolean,
  blur: number,
  grayscale: boolean,
  contrast: number,
  brightness: number,
  saturation: number,
  removeMetadata: boolean,
  originalSize: number,
  progressCallback: (progValue: number) => void,
  watermarkText?: string,
  watermarkFont?: string,
  watermarkSize?: number,
  watermarkColor?: string,
  watermarkOpacity?: number,
  flipHorizontal?: boolean,
  flipVertical?: boolean,
  rotateDegree?: number
): Promise<ProcessingResult> {
  const startTime = performance.now();
  progressCallback(10);

  // Converte a imagem para base64 para enviar ao servidor
  let base64Src = '';
  try {
    if (img.src.startsWith('data:')) {
      base64Src = img.src;
    } else {
      const response = await fetch(img.src);
      const blob = await response.blob();
      base64Src = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    }
  } catch (err) {
    console.warn('Failed to fetch image as base64, falling back to canvas snapshot...');
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = img.naturalWidth || img.width;
    tempCanvas.height = img.naturalHeight || img.height;
    const tempCtx = tempCanvas.getContext('2d');
    if (tempCtx) {
      tempCtx.drawImage(img, 0, 0);
      base64Src = tempCanvas.toDataURL('image/png');
    }
  }

  progressCallback(55);

  const apiPayload = {
    image: base64Src,
    format,
    quality,
    width: targetWidth,
    height: targetHeight,
    fit,
    sharpen,
    blur,
    grayscale,
    contrast,
    brightness,
    saturation,
    flipHorizontal,
    flipVertical,
    rotateDegree: rotateDegree || 0,
    removeMetadata,
    watermarkText,
    watermarkFont,
    watermarkSize,
    watermarkColor,
    watermarkOpacity,
  };

  progressCallback(75);

  // Tenta primeiro o servidor Sharp
  try {
    const apiRes = await fetchWithRetry('/api/optimize', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(apiPayload),
    });

    if (!apiRes.ok) throw new Error(`API returned error status: ${apiRes.status}`);

    const data = await apiRes.json();
    if (!data.success || !data.image) throw new Error(data.error || 'API optimization failed');

    progressCallback(90);

    const actualFormat = data.format || format;
    const resMime = `image/${actualFormat}`;
    const resBase64 = data.image.split(';base64,')[1];
    const byteCharacters = atob(resBase64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) byteNumbers[i] = byteCharacters.charCodeAt(i);
    const byteArray = new Uint8Array(byteNumbers);
    const finalBlob = new Blob([byteArray], { type: resMime });
    const url = URL.createObjectURL(finalBlob);

    const duration = (performance.now() - startTime) / 1000;

    let finalW = targetWidth;
    let finalH = targetHeight;
    try {
      const resultImg = await blobToImage(finalBlob);
      finalW = resultImg.naturalWidth;
      finalH = resultImg.naturalHeight;
    } catch {
      const ratio = img.naturalWidth / img.naturalHeight;
      if (fit === 'inside' || fit === 'contain') {
        const r = Math.min(targetWidth / img.naturalWidth, targetHeight / img.naturalHeight);
        finalW = Math.round(img.naturalWidth * r);
        finalH = Math.round(img.naturalHeight * r);
      }
    }

    console.log(`[ImageFlow] API optimization success: format=${actualFormat}, size=${finalBlob.size}`);
    
    const result: ProcessingResult = {
      size: finalBlob.size,
      width: finalW,
      height: finalH,
      reduction: Math.max(0, ((originalSize - finalBlob.size) / originalSize) * 100),
      url: url,
      format: actualFormat as ImageFormat,
      duration: parseFloat(duration.toFixed(2)),
    };

    progressCallback(100);
    return result;

  } catch (apiErr) {
    console.error('API optimization failed, running in-browser canvas backup...', apiErr);
    progressCallback(80);

    // Fallback via Canvas
    const backupResized = resizeCanvas(img, targetWidth, targetHeight, fit);
    const backupCtx = backupResized.getContext('2d');
    
    if (backupCtx) {
      if (grayscale) {
        const imgData = backupCtx.getImageData(0, 0, backupResized.width, backupResized.height);
        const d = imgData.data;
        for (let i = 0; i < d.length; i += 4) {
          const avg = (d[i] + d[i + 1] + d[i + 2]) / 3;
          d[i] = avg;
          d[i + 1] = avg;
          d[i + 2] = avg;
        }
        backupCtx.putImageData(imgData, 0, 0);
      }
      
      if (brightness !== 100 || contrast !== 100 || saturation !== 100) {
        backupCtx.filter = `brightness(${brightness}%) contrast(${contrast}%) saturate(${saturation}%)`;
        backupCtx.drawImage(backupResized, 0, 0);
        backupCtx.filter = 'none';
      }
      
      if (sharpen) applySharpen(backupCtx, backupResized.width, backupResized.height, 0.12);
      
      if (blur > 0) {
        backupCtx.filter = `blur(${Math.min(blur, 5)}px)`;
        backupCtx.drawImage(backupResized, 0, 0);
        backupCtx.filter = 'none';
      }
    }

    const { blob: backupBlob, actualFormat: backupFormat } = await canvasToBlobWithFallback(
      backupResized, format, quality
    );
    const backupUrl = URL.createObjectURL(backupBlob);
    const backupDuration = (performance.now() - startTime) / 1000;

    console.log(`[ImageFlow] Canvas fallback: format=${backupFormat}, size=${backupBlob.size}`);
    
    const result: ProcessingResult = {
      size: backupBlob.size,
      width: backupResized.width,
      height: backupResized.height,
      reduction: Math.max(0, ((originalSize - backupBlob.size) / originalSize) * 100),
      url: backupUrl,
      format: backupFormat,
      duration: parseFloat(backupDuration.toFixed(2)),
    };

    progressCallback(100);
    return result;
  }
}

/**
 * Estimator to show live output size projections before rendering.
 */
export function estimateCompressedSize(
  originalSize: number,
  originalWidth: number,
  originalHeight: number,
  targetWidth: number,
  targetHeight: number,
  format: ImageFormat,
  quality: number,
  category: string
): { avg: number; min: number; max: number; savingsPercent: number } {
  const targetPixels = targetWidth * targetHeight;
  let bpp = 1.0;
  
  if (format === 'avif') bpp = 0.05 + (quality / 100) * 0.18;
  else if (format === 'webp') bpp = 0.08 + (quality / 100) * 0.28;
  else if (format === 'jpeg') bpp = 0.12 + (quality / 100) * 0.35;
  else if (format === 'png') bpp = 0.25 + (quality / 100) * 0.5;

  if (category === 'logo') bpp *= 0.35;
  else if (category === 'ui') bpp *= 0.6;
  else bpp *= 1.15;

  let estimatedBytes = Math.round((targetPixels * bpp) / 8);
  if (estimatedBytes > originalSize) estimatedBytes = Math.round(originalSize * 0.9);

  const avg = Math.max(512, estimatedBytes);
  const min = Math.round(avg * 0.85);
  const max = Math.round(avg * 1.15);
  const savingsPercent = Math.round(Math.max(0, ((originalSize - avg) / originalSize) * 100));

  return { avg, min, max, savingsPercent };
}

/**
 * Batch variant helper function - USES SERVER API for consistent AVIF/WebP output
 */
export async function generateVariants(
  img: HTMLImageElement,
  format: ImageFormat,
  quality: number,
  fit: FitMode,
  widths: number[]
): Promise<{ [key: string]: VariantResult }> {
  const results: { [key: string]: VariantResult } = {};

  // Converte a imagem para base64
  let base64Src = '';
  try {
    if (img.src.startsWith('data:')) {
      base64Src = img.src;
    } else {
      const response = await fetch(img.src);
      const blob = await response.blob();
      base64Src = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
    }
  } catch (err) {
    console.warn('[ImageFlow] generateVariants: Failed to fetch image as base64', err);
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = img.naturalWidth;
    tempCanvas.height = img.naturalHeight;
    const tempCtx = tempCanvas.getContext('2d');
    if (tempCtx) {
      tempCtx.drawImage(img, 0, 0);
      base64Src = tempCanvas.toDataURL('image/png');
    }
  }

  // Gera variantes usando o servidor
  for (const w of widths) {
    if (img.naturalWidth < w && w > 320) continue;

    const calculatedHeight = Math.round((img.naturalHeight / img.naturalWidth) * w);

    try {
      const apiPayload = {
        image: base64Src,
        format,
        quality,
        width: w,
        height: calculatedHeight,
        fit,
        sharpen: false,
        blur: 0,
        grayscale: false,
        contrast: 100,
        brightness: 100,
        saturation: 100,
        flipHorizontal: false,
        flipVertical: false,
        rotateDegree: 0,
        removeMetadata: true,
      };

      const apiRes = await fetch('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(apiPayload),
      });

      if (!apiRes.ok) {
        console.warn(`[ImageFlow] generateVariants: API error for ${w}w, status: ${apiRes.status}`);
        continue;
      }

      const data = await apiRes.json();
      if (!data.success || !data.image) {
        console.warn(`[ImageFlow] generateVariants: API returned invalid data for ${w}w`);
        continue;
      }

      const actualFormat = data.format || format;
      const resMime = `image/${actualFormat}`;
      const resBase64 = data.image.split(';base64,')[1];
      const byteCharacters = atob(resBase64);
      const byteNumbers = new Array(byteCharacters.length);
      for (let i = 0; i < byteCharacters.length; i++) byteNumbers[i] = byteCharacters.charCodeAt(i);
      const byteArray = new Uint8Array(byteNumbers);
      const blob = new Blob([byteArray], { type: resMime });
      const url = URL.createObjectURL(blob);

      results[`${w}w`] = {
        width: w,
        height: calculatedHeight,
        size: blob.size,
        url,
        format: actualFormat as ImageFormat,
      };

      console.log(`[ImageFlow] generateVariants: ${w}w generated as ${actualFormat}, size=${blob.size}`);
    } catch (err) {
      console.warn(`[ImageFlow] generateVariants: Failed to generate ${w}w variant`, err);
    }
  }

  return results;
}