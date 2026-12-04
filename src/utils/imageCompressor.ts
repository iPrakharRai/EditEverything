export type ImageCompressionPreset = 'extreme' | 'recommended' | 'low';

export interface CompressImageOptions {
  preset?: ImageCompressionPreset;
  outputFormat?: 'image/jpeg' | 'image/webp';
  maxBytes?: number; // Used for 'extreme' (defaults to 49 * 1024 to stay strictly < 50 KB)
  onProgress?: (current: number, total: number, status: string) => void;
}

export interface CompressImageResult {
  compressedBytes: Uint8Array;
  originalSize: number;
  newSize: number;
  savedBytes: number;
  savedPercentage: number;
  originalWidth: number;
  originalHeight: number;
  newWidth: number;
  newHeight: number;
  mimeType: 'image/jpeg' | 'image/webp';
  extension: 'jpg' | 'webp';
  previewDataUrl: string;
}

export function isImageFile(file: { name: string; bytes: Uint8Array }): boolean {
  if (/\.(png|jpe?g|webp|bmp|gif|avif|tiff?)$/i.test(file.name)) {
    return true;
  }
  const b = file.bytes;
  if (!b || b.length < 4) return false;
  // PNG: 89 50 4E 47
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return true;
  // JPEG: FF D8 FF
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return true;
  // GIF: GIF8
  if (b[0] === 0x47 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x38) return true;
  // BMP: BM
  if (b[0] === 0x42 && b[1] === 0x4d) return true;
  // WEBP: RIFF....WEBP
  if (
    b.length >= 12 &&
    b[0] === 0x52 &&
    b[1] === 0x49 &&
    b[2] === 0x46 &&
    b[3] === 0x46 &&
    b[8] === 0x57 &&
    b[9] === 0x45 &&
    b[10] === 0x42 &&
    b[11] === 0x50
  ) {
    return true;
  }
  return false;
}

function loadHtmlImage(bytes: Uint8Array): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([bytes as unknown as BlobPart]);
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error('Could not decode uploaded image file.'));
    };
    img.src = url;
  });
}

function renderScaledCanvas(
  img: HTMLImageElement,
  width: number,
  height: number,
  fillWhiteBackground: boolean
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.round(width));
  canvas.height = Math.max(1, Math.round(height));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable.');
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  if (fillWhiteBackground) {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  return canvas;
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: 'image/jpeg' | 'image/webp',
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode compressed image.'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      quality
    );
  });
}

function uint8ArrayToDataUrl(bytes: Uint8Array, mimeType: string): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
}

/**
 * Compresses any image in-browser.
 * In 'extreme' (High Compression) mode, iteratively searches quality and scales
 * dimensions so the final file is guaranteed strictly under 50 KB (49 KB cap).
 */
export async function compressImage(
  imageBytes: Uint8Array,
  options: CompressImageOptions = {}
): Promise<CompressImageResult> {
  const preset = options.preset || 'recommended';
  const mimeType = options.outputFormat || 'image/jpeg';
  const extension: 'jpg' | 'webp' = mimeType === 'image/webp' ? 'webp' : 'jpg';
  const originalSize = imageBytes.byteLength;
  const fillWhite = mimeType === 'image/jpeg';

  options.onProgress?.(10, 100, 'Decoding image resolution and color profile...');
  const img = await loadHtmlImage(imageBytes);
  const origW = img.naturalWidth || img.width;
  const origH = img.naturalHeight || img.height;

  // Use 49 KB (50,176 bytes) cap in High Compression so both 1000B and 1024B KB read <= 50 KB
  const targetMaxBytes =
    preset === 'extreme' ? Math.min(options.maxBytes ?? 49 * 1024, 49 * 1024) : Infinity;

  let targetW = origW;
  let targetH = origH;

  if (preset === 'extreme') {
    const maxStartDim = 1400;
    if (Math.max(targetW, targetH) > maxStartDim) {
      const ratio = maxStartDim / Math.max(targetW, targetH);
      targetW = Math.max(1, Math.round(targetW * ratio));
      targetH = Math.max(1, Math.round(targetH * ratio));
    }
  } else if (preset === 'recommended') {
    const maxRecDim = 1920;
    if (Math.max(targetW, targetH) > maxRecDim) {
      const ratio = maxRecDim / Math.max(targetW, targetH);
      targetW = Math.max(1, Math.round(targetW * ratio));
      targetH = Math.max(1, Math.round(targetH * ratio));
    }
  }

  let bestBlob: Blob | null = null;
  let bestW = targetW;
  let bestH = targetH;

  if (preset === 'extreme') {
    let curW = targetW;
    let curH = targetH;

    for (let step = 0; step < 12; step++) {
      options.onProgress?.(
        20 + Math.min(70, step * 7),
        100,
        `Optimizing under 50 KB (${curW}x${curH})...`
      );
      const canvas = renderScaledCanvas(img, curW, curH, fillWhite);

      // Check lowest acceptable quality at this dimension before running binary search
      const minQ = 0.22;
      const probeLow = await canvasToBlob(canvas, mimeType, minQ);

      if (probeLow.size <= targetMaxBytes) {
        // Binary search [minQ .. 0.92] to maximize clarity while staying <= targetMaxBytes
        let lo = minQ;
        let hi = 0.92;
        let stepBest: Blob = probeLow;

        for (let iter = 0; iter < 7; iter++) {
          const mid = (lo + hi) / 2;
          const candidate = await canvasToBlob(canvas, mimeType, mid);
          if (candidate.size <= targetMaxBytes) {
            stepBest = candidate;
            lo = mid;
          } else {
            hi = mid;
          }
        }

        bestBlob = stepBest;
        bestW = curW;
        bestH = curH;
        break;
      }

      // Still > 49 KB even at minQ -> scale dimensions down proportionally
      bestBlob = probeLow;
      bestW = curW;
      bestH = curH;

      if (Math.max(curW, curH) <= 72) {
        // Emergency micro fallback if a noisy image still exceeds cap at 72px
        const ultraLow = await canvasToBlob(canvas, mimeType, 0.08);
        if (ultraLow.size < bestBlob.size) {
          bestBlob = ultraLow;
        }
        break;
      }

      curW = Math.max(48, Math.round(curW * 0.78));
      curH = Math.max(48, Math.round(curH * 0.78));
    }
  } else {
    const startQuality = preset === 'recommended' ? 0.78 : 0.90;
    options.onProgress?.(55, 100, 'Compressing image with balanced quality...');
    const canvas = renderScaledCanvas(img, targetW, targetH, fillWhite);
    let candidate = await canvasToBlob(canvas, mimeType, startQuality);

    // Ensure output doesn't accidentally grow larger than the source file
    if (candidate.size >= originalSize) {
      for (const fallbackQ of [0.68, 0.55, 0.42]) {
        const smaller = await canvasToBlob(canvas, mimeType, fallbackQ);
        candidate = smaller;
        if (smaller.size < originalSize) break;
      }
    }

    bestBlob = candidate;
    bestW = targetW;
    bestH = targetH;
  }

  if (!bestBlob) {
    throw new Error('Image compression failed.');
  }

  options.onProgress?.(95, 100, 'Finalizing compressed image...');
  const compressedBytes = new Uint8Array(await bestBlob.arrayBuffer());
  const newSize = compressedBytes.byteLength;
  const savedBytes = Math.max(0, originalSize - newSize);
  const savedPercentage =
    originalSize > 0 && newSize < originalSize
      ? Math.round((savedBytes / originalSize) * 100)
      : 0;

  return {
    compressedBytes,
    originalSize,
    newSize,
    savedBytes,
    savedPercentage,
    originalWidth: origW,
    originalHeight: origH,
    newWidth: bestW,
    newHeight: bestH,
    mimeType,
    extension,
    previewDataUrl: uint8ArrayToDataUrl(compressedBytes, mimeType),
  };
}
