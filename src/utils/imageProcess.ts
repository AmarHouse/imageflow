import { ImageFormat, FitMode, ProcessingResult, ContentCategory, VariantResult } from '../types';

/**
 * Calculates Peak Signal-to-Noise Ratio (PSNR) between original image data and compressed image data.
 */
function calculatePSNR(originalData: Uint8ClampedArray, compressedData: Uint8ClampedArray): number {
  let mse = 0;
  const len = originalData.length;
  let count = 0;

  for (let i = 0; i < len; i += 4) {
    const r1 = originalData[i];
    const g1 = originalData[i + 1];
    const b1 = originalData[i + 2];
    const r2 = compressedData[i];
    const g2 = compressedData[i + 1];
    const b2 = compressedData[i + 2];

    mse += (r1 - r2) ** 2 + (g1 - g2) ** 2 + (b1 - b2) ** 2;
    count += 3;
  }

  if (mse === 0) return 99;
  mse = mse / count;
  return 10 * Math.log10((255 * 255) / mse);
}

function blobToImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Failed to load blob as image')); };
    img.src = url;
  });
}

export function fileToImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
    img.src = url;
  });
}

export function autoDetectContentType(img: HTMLImageElement, name: string): ContentCategory {
  const ext = name.split('.').pop()?.toLowerCase() || '';
  if (ext === 'svg' || ext === 'gif') return 'logo';

  const canvas = document.createElement('canvas');
  canvas.width = Math.min(100, img.width);
  canvas.height = Math.min(100, img.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return 'unknown';

  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const data = imgData.data;

  let transparentPixels = 0;
  const colorMap = new Set<string>();

  for (let i = 0; i < data.length; i += 16) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];
    if (a < 128) transparentPixels++;
    const key = `${Math.floor(r / 16)},${Math.floor(g / 16)},${Math.floor(b / 16)}`;
    colorMap.add(key);
  }

  const sampleCount = data.length / 16;
  const transRatio = transparentPixels / sampleCount;
  if (transRatio > 0.15) return 'logo';

  const uniqueRatio = colorMap.size / sampleCount;
  if (uniqueRatio < 0.12) return 'ui';
  return 'photo';
}

function resizeCanvas(
  source: HTMLCanvasElement | HTMLImageElement,
  targetWidth: number,
  targetHeight: number,
  fit: FitMode,
  bgColor: string = '#ffffff'
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) return canvas;

  let sw = 'naturalWidth' in source ? (source as HTMLImageElement).naturalWidth : (source as HTMLCanvasElement).width;
  let sh = 'naturalHeight' in source ? (source as HTMLImageElement).naturalHeight : (source as HTMLCanvasElement).height;

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, targetWidth, targetHeight);

  let currentCanvas = document.createElement('canvas');
  currentCanvas.width = 'naturalWidth' in source ? (source as HTMLImageElement).naturalWidth : (source as HTMLCanvasElement).width;
  currentCanvas.height = 'naturalHeight' in source ? (source as HTMLImageElement).naturalHeight : (source as HTMLCanvasElement).height;
  const currentCtx = currentCanvas.getContext('2d')!;
  currentCtx.drawImage(source, 0, 0);

  let curW = currentCanvas.width;
  let curH = currentCanvas.height;

  while (curW > targetWidth * 2 && curH > targetHeight * 2) {
    const nextW = Math.floor(curW / 2);
    const nextH = Math.floor(curH / 2);
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = nextW;
    tempCanvas.height = nextH;
    const tempCtx = tempCanvas.getContext('2d')!;
    tempCtx.drawImage(currentCanvas, 0, 0, curW, curH, 0, 0, nextW, nextH);
    currentCanvas = tempCanvas;
    curW = nextW;
    curH = nextH;
  }

  if (fit === 'inside' || fit === 'contain') {
    const ratio = Math.min(targetWidth / sw, targetHeight / sh);
    const dw = sw * ratio;
    const dh = sh * ratio;
    if (fit === 'inside') {
      canvas.width = Math.round(dw);
      canvas.height = Math.round(dh);
    }
    const dx = (canvas.width - dw) / 2;
    const dy = (canvas.height - dh) / 2;
    ctx.drawImage(currentCanvas, 0, 0, currentCanvas.width, currentCanvas.height, dx, dy, dw, dh);
  } else {
    ctx.drawImage(currentCanvas, 0, 0, currentCanvas.width, currentCanvas.height, 0, 0, targetWidth, targetHeight);
  }

  return canvas;
}

function applySharpen(ctx: CanvasRenderingContext2D, width: number, height: number, strength: number = 0.12) {
  if (width === 0 || height === 0) return;
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const output = new Uint8ClampedArray(data.length);
  const w = width;
  const h = height;

  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const center = data[idx + c];
        const top = data[((y - 1) * w + x) * 4 + c];
        const left = data[(y * w + x - 1) * 4 + c];
        const right = data[(y * w + x + 1) * 4 + c];
        const bottom = data[((y + 1) * w + x) * 4 + c];
        const val = center * (1 + 4 * strength) - (top + left + right + bottom) * strength;
        output[idx + c] = val > 255 ? 255 : val < 0 ? 0 : val;
      }
      output[idx + 3] = data[idx + 3];
    }
  }

  for (let i = 0; i < data.length; i++) {
    if (output[i] === 0 && (i % 4 !== 3)) {
      output[i] = data[i];
    } else if (output[i] === 0) {
      output[i] = 255;
    }
  }

  ctx.putImageData(new ImageData(output, w, h), 0, 0);
}

function canvasToBlob(canvas: HTMLCanvasElement, format: ImageFormat, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const mimeType = format === 'avif' ? 'image/avif' : 'image/webp';
    const qValue = quality / 100;

    canvas.toBlob(
      (blob) => {
        if (blob) {
          if (format === 'avif' && blob.type !== 'image/avif' && blob.type !== 'image/webp') {
            // Fallback to WebP when AVIF not supported
            canvasToBlob(canvas, 'webp', quality).then(resolve).catch(reject);
          } else {
            resolve(blob);
          }
        } else {
          reject(new Error('Failed to encode canvas to blob'));
        }
      },
      mimeType,
      qValue
    );
  });
}

async function performAdaptiveCompression(
  canvas: HTMLCanvasElement,
  format: ImageFormat,
  initialQuality: number,
  originalImgData: ImageData
): Promise<{ blob: Blob; finalQuality: number }> {
  const qualitySteps = [40, 50, 60, 70, 80, 90];
  let lastBestBlob: Blob | null = null;
  let lastBestQuality = initialQuality;
  const targetMinPSNR = 38.0;

  for (const q of qualitySteps) {
    try {
      const blob = await canvasToBlob(canvas, format, q);
      const testImg = await blobToImage(blob);
      const testCanvas = document.createElement('canvas');
      testCanvas.width = canvas.width;
      testCanvas.height = canvas.height;
      const testCtx = testCanvas.getContext('2d')!;
      testCtx.drawImage(testImg, 0, 0);
      const testImgData = testCtx.getImageData(0, 0, canvas.width, canvas.height);
      const psnr = calculatePSNR(originalImgData.data, testImgData.data);
      lastBestBlob = blob;
      lastBestQuality = q;
      if (psnr >= targetMinPSNR) break;
    } catch (e) {
      console.error('perceptual test failed for quality', q, e);
    }
  }

  if (!lastBestBlob) {
    const fallbackBlob = await canvasToBlob(canvas, format, initialQuality);
    return { blob: fallbackBlob, finalQuality: initialQuality };
  }
  return { blob: lastBestBlob, finalQuality: lastBestQuality };
}

async function fetchWithRetry(url: string, options: RequestInit, maxRetries: number = 3): Promise<Response> {
  let retries = 0;
  let delay = 1000;

  while (true) {
    try {
      const res = await fetch(url, options);
      if (res.status === 429) {
        if (retries >= maxRetries) throw new Error('API returned 429 (Too Many Requests). Maximum retries reached.');
        await new Promise((resolve) => setTimeout(resolve, delay));
        retries++;
        delay *= 2;
        continue;
      }
      return res;
    } catch (err: any) {
      if (retries >= maxRetries) throw err;
      await new Promise((resolve) => setTimeout(resolve, delay));
      retries++;
      delay *= 2;
    }
  }
}

export async function optimizeSingleImage(
  img: HTMLImageElement,
  format: ImageFormat,
  targetWidth: number,
  targetHeight: number,
  fit: FitMode,
  quality: number,
  adaptive: boolean,
  sharpen: boolean,
  removeMetadata: boolean,
  originalSize: number,
  progressCallback: (progValue: number) => void,
  watermarkText?: string,
  watermarkFont?: string,
  watermarkSize?: number,
  watermarkColor?: string,
  watermarkOpacity?: number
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

    let fallbackFormat: ImageFormat = format;
    try {
      const testCanvas = document.createElement('canvas');
      testCanvas.width = 1;
      testCanvas.height = 1;
      const testBlob = await new Promise<Blob | null>((resolve) => testCanvas.toBlob(resolve, 'image/avif', 0.1));
      if (!testBlob || testBlob.type !== 'image/avif') {
        console.warn('AVIF not supported in browser, falling back to WebP for client-side processing');
        fallbackFormat = 'webp';
      }
    } catch {
      fallbackFormat = 'webp';
    }

    const backupResized = resizeCanvas(img, targetWidth, targetHeight, fit);
    const backupCtx = backupResized.getContext('2d');
    if (sharpen && backupCtx) applySharpen(backupCtx, backupResized.width, backupResized.height, 0.12);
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

export function getOutputFilename(name: string, customName: string | undefined, format: string): string {
  const baseName = customName || name;
  const dotIndex = baseName.lastIndexOf('.');
  const nameWithoutExt = dotIndex !== -1 ? baseName.substring(0, dotIndex) : baseName;
  return `${nameWithoutExt}.${format}`;
}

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

    try {
      const canvas = resizeCanvas(img, w, calculatedHeight, fit);
      const dataUrl = canvas.toDataURL('image/png');
      const res = await fetchWithRetry('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: dataUrl, format, quality, width: w, height: calculatedHeight, fit, removeMetadata: true,
        }),
      });
      const data = await res.json();
      if (data.success && data.image) {
        const actualFormat = data.format || format;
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
      blob = await canvasToBlob(canvas, format, quality);
      finalUrl = URL.createObjectURL(blob);
    }

    results[`${w}w`] = { width: w, height: calculatedHeight, size: blob.size, url: finalUrl, format: format };
  }

  return results;
}