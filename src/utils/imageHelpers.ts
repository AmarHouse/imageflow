import { ImageFormat, FitMode, ContentCategory } from '../types';

export function blobToImage(blob: Blob): Promise<HTMLImageElement> {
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

export function applySharpen(ctx: CanvasRenderingContext2D, width: number, height: number, strength: number = 0.12) {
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
    if (output[i] === 0 && (i % 4 !== 3)) output[i] = data[i];
    else if (output[i] === 0) output[i] = 255;
  }
  ctx.putImageData(new ImageData(output, w, h), 0, 0);
}

export function canvasToBlob(canvas: HTMLCanvasElement, format: ImageFormat, quality: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    const mimeType = format === 'avif' ? 'image/avif' : format === 'jpeg' ? 'image/jpeg' : format === 'png' ? 'image/png' : 'image/webp';
    const qValue = quality / 100;
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Failed to encode canvas to blob'));
      },
      mimeType,
      qValue
    );
  });
}

export async function fetchWithRetry(url: string, options: RequestInit, maxRetries: number = 3): Promise<Response> {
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

/**
 * Utility to generate output download filename with the correct current format extension.
 */
export function getOutputFilename(name: string, customName: string | undefined, format: string): string {
  const baseName = customName || name;
  const dotIndex = baseName.lastIndexOf('.');
  const nameWithoutExt = dotIndex !== -1 ? baseName.substring(0, dotIndex) : baseName;
  return `${nameWithoutExt}.${format}`;
}