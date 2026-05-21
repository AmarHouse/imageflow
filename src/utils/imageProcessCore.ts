import { ImageFormat, FitMode, ProcessingResult, VariantResult } from '../types';
import { blobToImage, resizeCanvas, applySharpen, canvasToBlob, fetchWithRetry } from './imageHelpers';

/**
 * Testa se o navegador suporta um determinado formato de imagem.
 */
function supportsFormat(format: ImageFormat): boolean {
  if (format === 'jpeg' || format === 'png') return true; // sempre suportados
  if (format === 'webp') {
    try {
      const canvas = document.createElement('canvas');
      return canvas.toDataURL('image/webp').indexOf('image/webp') === 0;
    } catch {
      return false;
    }
  }
  if (format === 'avif') {
    try {
      const canvas = document.createElement('canvas');
      canvas.width = 1;
      canvas.height = 1;
      // Test síncrono mais confiável
      const dataUrl = canvas.toDataURL('image/avif', 0.1);
      return dataUrl.indexOf('image/avif') === 0;
    } catch {
      return false;
    }
  }
  return true;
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

    // Fallback: respeita o formato original, exceto AVIF se não for suportado
    let fallbackFormat: ImageFormat = format;
    if (!supportsFormat(format)) {
      if (format === 'avif') {
        fallbackFormat = 'webp';
        console.warn('AVIF not supported in browser, falling back to WebP for client-side processing');
      } else {
        fallbackFormat = 'png';
        console.warn(`Format ${format} not supported, falling back to PNG`);
      }
    }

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

    const backupBlob = await canvasToBlob(backupResized, fallbackFormat, quality);
    const backupUrl = URL.createObjectURL(backupBlob);
    const backupDuration = (performance.now() - startTime) / 1000;

    const result: ProcessingResult = {
      size: backupBlob.size,
      width: backupResized.width,
      height: backupResized.height,
      reduction: Math.max(0, ((originalSize - backupBlob.size) / originalSize) * 100),
      url: backupUrl,
      format: fallbackFormat,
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
 * Batch variant helper function
 */
export async function generateVariants(
  img: HTMLImageElement,
  format: ImageFormat,
  quality: number,
  fit: FitMode,
  widths: number[]
): Promise<{ [key: string]: VariantResult }> {
  const results: { [key: string]: VariantResult } = {};

  for (const w of widths) {
    if (img.naturalWidth < w && w > 320) continue;

    const calculatedHeight = Math.round((img.naturalHeight / img.naturalWidth) * w);
    let blob: Blob;
    let finalUrl = '';

    // Respeita o formato original nos variantes também
    let variantFormat: ImageFormat = format;
    if (!supportsFormat(format) && format === 'avif') {
      variantFormat = 'webp';
    }

    try {
      const canvas = resizeCanvas(img, w, calculatedHeight, fit);
      const dataUrl = canvas.toDataURL('image/png');
      const res = await fetchWithRetry('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: dataUrl, format: variantFormat, quality, width: w, height: calculatedHeight, fit, removeMetadata: true }),
      });
      const data = await res.json();
      if (data.success && data.image) {
        const actualFormat = data.format || variantFormat;
        const resBase64 = data.image.split(';base64,')[1];
        const byteCharacters = atob(resBase64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) byteNumbers[i] = byteCharacters.charCodeAt(i);
        const byteArray = new Uint8Array(byteNumbers);
        blob = new Blob([byteArray], { type: `image/${actualFormat}` });
        finalUrl = URL.createObjectURL(blob);
      } else {
        throw new Error('API variant failed');
      }
    } catch (err) {
      console.warn('API variant failed, falling back to local canvas...', err);
      const canvas = resizeCanvas(img, w, calculatedHeight, fit);
      blob = await canvasToBlob(canvas, variantFormat, quality);
      finalUrl = URL.createObjectURL(blob);
    }

    results[`${w}w`] = { width: w, height: calculatedHeight, size: blob.size, url: finalUrl, format: variantFormat };
  }

  return results;
}