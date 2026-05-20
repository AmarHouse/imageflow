import { ImageFormat, FitMode, ProcessingResult, ContentCategory, VariantResult } from '../types';

/**
 * Calculates Peak Signal-to-Noise Ratio (PSNR) between original image data and compressed image data.
 * This acts as our client-side Butteraugli/SSIM perceptual similarity metric.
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

  if (mse === 0) return 99; // Perfect identical match

  mse = mse / count;
  const psnr = 10 * Math.log10((255 * 255) / mse);
  return psnr;
}

/**
 * Helper to turn a blob into an Image helper
 */
function blobToImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load blob as image'));
    };
    img.src = url;
  });
}

/**
 * Helper to turn an image URL or File into an HTMLImageElement
 */
export function fileToImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      resolve(img);
    };
    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(e);
    };
    img.src = url;
  });
}

/**
 * Analyzes pixels from an image to auto-detect its content category.
 */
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
  let uniqueColorCount = 0;
  // Let's count some representative pixels
  const colorMap = new Set<string>();

  for (let i = 0; i < data.length; i += 16) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];
    const a = data[i + 3];

    if (a < 128) {
      transparentPixels++;
    }

    // bucket into chunks
    const key = `${Math.floor(r / 16)},${Math.floor(g / 16)},${Math.floor(b / 16)}`;
    colorMap.add(key);
  }

  const sampleCount = data.length / 16;
  const transRatio = transparentPixels / sampleCount;

  // If high transparency, likely a Logo/UI component
  if (transRatio > 0.15) {
    return 'logo';
  }

  // Large areas with limited palette and sharp lines: logo/screenshot
  // High color entropy and gradients: photorealistic
  const uniqueRatio = colorMap.size / sampleCount;
  if (uniqueRatio < 0.12) {
    return 'ui'; // Screenshots, illustrations, or vector graphics
  }

  return 'photo'; // Rich gradients, photography
}

/**
 * Multi-step high-quality canvas resizing (prevents aliasing)
 */
export function resizeCanvas(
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

  // Calculate coordinates to fit/cover
  let sw = 'naturalWidth' in source ? (source as HTMLImageElement).naturalWidth : (source as HTMLCanvasElement).width;
  let sh = 'naturalHeight' in source ? (source as HTMLImageElement).naturalHeight : (source as HTMLCanvasElement).height;

  let dx = 0;
  let dy = 0;
  let dw = targetWidth;
  let dh = targetHeight;

  if (fit === 'cover') {
    const sourceRatio = sw / sh;
    const targetRatio = targetWidth / targetHeight;
    if (sourceRatio > targetRatio) {
      // clip source horizontally
      const newWidth = sh * targetRatio;
      const offset = (sw - newWidth) / 2;
      sw = newWidth;
      // Start clipping at center
      // Since advanced clipping requires drawing with sub-dimensions, we scale first:
    } else {
      // clip source vertically
      const newHeight = sw / targetRatio;
      const offset = (sh - newHeight) / 2;
      sh = newHeight;
    }
  }

  ctx.fillStyle = bgColor;
  ctx.fillRect(0, 0, targetWidth, targetHeight);

  // For very high-quality resize downscales, we iteratively downscale by 50% steps (multi-step downsampling)
  // This avoids pixelation/aliasing and maintains sharpness.
  let currentCanvas = document.createElement('canvas');
  currentCanvas.width = 'naturalWidth' in source ? (source as HTMLImageElement).naturalWidth : (source as HTMLCanvasElement).width;
  currentCanvas.height = 'naturalHeight' in source ? (source as HTMLImageElement).naturalHeight : (source as HTMLCanvasElement).height;
  const currentCtx = currentCanvas.getContext('2d')!;
  currentCtx.drawImage(source, 0, 0);

  let curW = currentCanvas.width;
  let curH = currentCanvas.height;

  // We loop to scale down progressively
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

  // Draw final centered
  if (fit === 'inside') {
    const ratio = Math.min(targetWidth / sw, targetHeight / sh);
    dw = sw * ratio;
    dh = sh * ratio;
    dx = (targetWidth - dw) / 2;
    dy = (targetHeight - dh) / 2;
    // Overwrite canvas size for inside/contain to not add black or white borders unless cover is explicitly asked
    canvas.width = Math.round(dw);
    canvas.height = Math.round(dh);
    ctx.drawImage(currentCanvas, 0, 0, currentCanvas.width, currentCanvas.height, 0, 0, canvas.width, canvas.height);
  } else if (fit === 'contain') {
    const ratio = Math.min(targetWidth / sw, targetHeight / sh);
    dw = sw * ratio;
    dh = sh * ratio;
    dx = (targetWidth - dw) / 2;
    dy = (targetHeight - dh) / 2;
    ctx.drawImage(currentCanvas, 0, 0, currentCanvas.width, currentCanvas.height, dx, dy, dw, dh);
  } else {
    // cover
    ctx.drawImage(currentCanvas, 0, 0, currentCanvas.width, currentCanvas.height, 0, 0, targetWidth, targetHeight);
  }

  return canvas;
}

/**
 * Kernel convolution filter for sharpening images nicely
 */
export function applySharpen(ctx: CanvasRenderingContext2D, width: number, height: number, strength: number = 0.12) {
  if (width === 0 || height === 0) return;
  const imgData = ctx.getImageData(0, 0, width, height);
  const data = imgData.data;
  const output = new Uint8ClampedArray(data.length);
  const w = width;
  const h = height;

  // Run a quick high-contrast sharpen convolution filter
  for (let y = 1; y < h - 1; y++) {
    for (let x = 1; x < w - 1; x++) {
      const idx = (y * w + x) * 4;
      for (let c = 0; c < 3; c++) {
        const center = data[idx + c];
        const top = data[((y - 1) * w + x) * 4 + c];
        const left = data[(y * w + x - 1) * 4 + c];
        const right = data[(y * w + x + 1) * 4 + c];
        const bottom = data[((y + 1) * w + x) * 4 + c];

        // Center receives a big boost, neighbors pull it back slightly
        const val = center * (1 + 4 * strength) - (top + left + right + bottom) * strength;
        output[idx + c] = val > 255 ? 255 : val < 0 ? 0 : val;
      }
      output[idx + 3] = data[idx + 3]; // Alpha copy
    }
  }

  // Handle margins
  for (let i = 0; i < data.length; i++) {
    if (output[i] === 0 && (i % 4 !== 3)) {
      output[i] = data[i];
    } else if (output[i] === 0) {
      output[i] = 255; // Solid background alpha margin safety
    }
  }

  const resultImgData = new ImageData(output, w, h);
  ctx.putImageData(resultImgData, 0, 0);
}

/**
 * Encodes canvas to Blob with support for AVIF and WebP.
 */
export function canvasToBlob(canvas: HTMLCanvasElement, format: ImageFormat, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    let mimeType = 'image/webp';
    if (format === 'avif') mimeType = 'image/avif';

    // Quality parameters are mapped between 0.0 and 1.0
    const qValue = quality / 100;

    canvas.toBlob(
      (blob) => {
        if (blob) {
          // If we requested AVIF or WebP but the browser silently gave us a PNG (fallback due to lack of support)
          if (mimeType !== blob.type && blob.type === 'image/png') {
            if (format === 'avif') {
              console.warn('AVIF encoding not supported natively in this browser, falling back to WebP...');
              // Let's encode as WebP instead, which has wide modern support!
              canvasToBlob(canvas, 'webp', quality).then(resolve).catch(reject);
            } else {
              // WebP unsupported as well, return PNG container
              resolve(blob);
            }
          } else {
            resolve(blob);
          }
        } else {
          // If blob itself is null
          if (format === 'avif') {
            console.warn('AVIF encoding failed, falling back to WebP...');
            canvasToBlob(canvas, 'webp', quality).then(resolve).catch(reject);
          } else {
            reject(new Error('Failed to encode canvas to blob'));
          }
        }
      },
      mimeType,
      qValue
    );
  });
}

/**
 * Runs adaptive perceptual compression to find the smallest file size with outstanding visual fidelity.
 */
async function performAdaptiveCompression(
  canvas: HTMLCanvasElement,
  format: ImageFormat,
  initialQuality: number,
  originalImgData: ImageData
): Promise<{ blob: Blob; finalQuality: number }> {
  // Let's test a sequence of qualities to see which gives us the perfect compression
  const qualitySteps = [40, 50, 60, 70, 80, 90];
  let lastBestBlob: Blob | null = null;
  let lastBestQuality = initialQuality;

  // We want to achieve a target PSNR between 37 and 42 dB (excellent visual matches)
  const targetMinPSNR = 38.0;

  for (const q of qualitySteps) {
    try {
      const blob = await canvasToBlob(canvas, format, q);
      const testImg = await blobToImage(blob);

      // Draw custom temp test canvas to compare pixel deviations
      const testCanvas = document.createElement('canvas');
      testCanvas.width = canvas.width;
      testCanvas.height = canvas.height;
      const testCtx = testCanvas.getContext('2d')!;
      testCtx.drawImage(testImg, 0, 0);
      const testImgData = testCtx.getImageData(0, 0, canvas.width, canvas.height);

      const psnr = calculatePSNR(originalImgData.data, testImgData.data);
      lastBestBlob = blob;
      lastBestQuality = q;

      // If PSNR meets or exceeds our high quality metric, we found the optimal lowest size!
      if (psnr >= targetMinPSNR) {
        break;
      }
    } catch (e) {
      console.error('perceptual test failed for quality', q, e);
    }
  }

  // fallback if everything failed
  if (!lastBestBlob) {
    const fallbackBlob = await canvasToBlob(canvas, format, initialQuality);
    return { blob: fallbackBlob, finalQuality: initialQuality };
  }

  return { blob: lastBestBlob, finalQuality: lastBestQuality };
}

/**
 * Post data or request with automatic retry on 429 rate limit or network connectivity issues
 */
async function fetchWithRetry(url: string, options: RequestInit, maxRetries: number = 3): Promise<Response> {
  let retries = 0;
  let delay = 1000;

  while (true) {
    try {
      const res = await fetch(url, options);

      // Handle rate limit (429) specifically
      if (res.status === 429) {
        if (retries >= maxRetries) {
          throw new Error('API returned 429 (Too Many Requests). Maximum retries reached.');
        }
        console.warn(`API returned 429. Retrying in ${delay}ms... (Attempt ${retries + 1}/${maxRetries})`);
        await new Promise((resolve) => setTimeout(resolve, delay));
        retries++;
        delay *= 2; // exponential backoff
        continue;
      }

      return res;
    } catch (err: any) {
      if (retries >= maxRetries) {
        throw err;
      }
      console.warn(`Fetch error or 429, retrying in ${delay}ms... (Attempt ${retries + 1}/${maxRetries}):`, err.message || err);
      await new Promise((resolve) => setTimeout(resolve, delay));
      retries++;
      delay *= 2;
    }
  }
}

/**
 * Main function to execute image processing.
 * Wraps canvas work in timed asynchronous resolution to keep UI running perfectly fluidly.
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

  // 1. Convert original image source into high-resolution base64 data URL
  progressCallback(25);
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
    console.warn('Failed to fetch original blob directly, falling back to canvas base64 conversion...', err);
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

  // 2. Call our backend Express + Sharp optimization engine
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
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(apiPayload),
    });

    if (!apiRes.ok) {
      throw new Error(`API returned error status: ${apiRes.status}`);
    }

    const data = await apiRes.json();
    if (!data.success || !data.image) {
      throw new Error(data.error || 'API optimization failed');
    }

    progressCallback(90);

    const resMime = `image/${format}`;
    const resBase64 = data.image.split(';base64,')[1];
    const byteCharacters = atob(resBase64);
    const byteNumbers = new Array(byteCharacters.length);
    for (let i = 0; i < byteCharacters.length; i++) {
      byteNumbers[i] = byteCharacters.charCodeAt(i);
    }
    const byteArray = new Uint8Array(byteNumbers);
    const finalBlob = new Blob([byteArray], { type: resMime });
    const url = URL.createObjectURL(finalBlob);

    const duration = (performance.now() - startTime) / 1000;
    
    // Read actual dimensions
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
      format: format,
      duration: parseFloat(duration.toFixed(2)),
    };

    progressCallback(100);
    return result;

  } catch (apiErr) {
    console.error('API optimization failed, running in-browser canvas backup...', apiErr);
    progressCallback(80);
    const backupResized = resizeCanvas(img, targetWidth, targetHeight, fit);
    const backupCtx = backupResized.getContext('2d');
    if (sharpen && backupCtx) {
      applySharpen(backupCtx, backupResized.width, backupResized.height, 0.12);
    }
    const backupBlob = await canvasToBlob(backupResized, format, quality);
    const backupUrl = URL.createObjectURL(backupBlob);
    const backupDuration = (performance.now() - startTime) / 1000;

    const result: ProcessingResult = {
      size: backupBlob.size,
      width: backupResized.width,
      height: backupResized.height,
      reduction: Math.max(0, ((originalSize - backupBlob.size) / originalSize) * 100),
      url: backupUrl,
      format: backupBlob.type.replace('image/', '') as ImageFormat,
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

  // Bits per pixel empirical scale based on format and quality
  let bpp = 1.0; 
  
  if (format === 'avif') {
    bpp = 0.05 + (quality / 100) * 0.18;
  } else if (format === 'webp') {
    bpp = 0.08 + (quality / 100) * 0.28;
  }

  // Adjust bpp by detected content style
  if (category === 'logo') {
    bpp *= 0.35; 
  } else if (category === 'ui') {
    bpp *= 0.6; 
  } else {
    bpp *= 1.15; 
  }

  // Raw estimated bytes
  let estimatedBytes = Math.round((targetPixels * bpp) / 8);

  // Clamp estimate to be realistic compared to original size
  if (estimatedBytes > originalSize) {
    estimatedBytes = Math.round(originalSize * 0.9);
  }

  const avg = Math.max(512, estimatedBytes);
  const min = Math.round(avg * 0.85);
  const max = Math.round(avg * 1.15);
  const savingsPercent = Math.round(Math.max(0, ((originalSize - avg) / originalSize) * 100));

  return { avg, min, max, savingsPercent };
}

/**
 * Utility to generate output download filename with the correct current format extension.
 */
export function getOutputFilename(name: string, customName: string | undefined, format: string): string {
  const baseName = customName || name;
  const dotIndex = baseName.lastIndexOf('.');
  const nameWithoutExt = dotIndex !== -1 ? baseName.substring(0, dotIndex) : baseName;
  return `${nameWithoutExt}.${format}`;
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
    if (img.naturalWidth < w && w > 320) {
      // Don't upscale unnecessarily unless small width fallback
      continue;
    }

    const calculatedHeight = Math.round((img.naturalHeight / img.naturalWidth) * w);
    let blob: Blob;
    let finalUrl = '';

    try {
      // Draw to standard canvas first to scale
      const canvas = resizeCanvas(img, w, calculatedHeight, fit);
      const dataUrl = canvas.toDataURL('image/png');
      const res = await fetchWithRetry('/api/optimize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: dataUrl,
          format,
          quality,
          width: w,
          height: calculatedHeight,
          fit,
          removeMetadata: true,
        }),
      });
      const data = await res.json();
      if (data.success && data.image) {
        const resBase64 = data.image.split(';base64,')[1];
        const byteCharacters = atob(resBase64);
        const byteNumbers = new Array(byteCharacters.length);
        for (let i = 0; i < byteCharacters.length; i++) {
          byteNumbers[i] = byteCharacters.charCodeAt(i);
        }
        const byteArray = new Uint8Array(byteNumbers);
        blob = new Blob([byteArray], { type: `image/${format}` });
        finalUrl = URL.createObjectURL(blob);
      } else {
        throw new Error('API variant failed');
      }
    } catch (err) {
      console.warn('API variant failed, falling back to local canvas WebP fallback...', err);
      const canvas = resizeCanvas(img, w, calculatedHeight, fit);
      blob = await canvasToBlob(canvas, 'webp', quality);
      finalUrl = URL.createObjectURL(blob);
    }

    results[`${w}w`] = {
      width: w,
      height: calculatedHeight,
      size: blob.size,
      url: finalUrl,
      format: format === 'avif' ? (blob.type.replace('image/', '') as ImageFormat) : format,
    };
  }

  return results;
}
