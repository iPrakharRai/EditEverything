import { PDFDocument } from 'pdf-lib';

export type PhotoPrepMode = 'photo' | 'signature' | 'signature-png';
export type FitMode = 'cover' | 'contain';

export interface PhotoPreset {
  id: string;
  label: string;
  sublabel: string;
  width: number;
  height: number;
  maxKb: number;
  mode: PhotoPrepMode;
  fit: FitMode;
  cleanThreshold: number;
}

export const PHOTO_SIGNATURE_PRESETS: PhotoPreset[] = [
  {
    id: 'upsc-ssc-photo',
    label: 'Exam Photo (20–50 KB)',
    sublabel: 'UPSC, SSC, IBPS, NEET • 200×230 px',
    width: 200,
    height: 230,
    maxKb: 48,
    mode: 'photo',
    fit: 'cover',
    cleanThreshold: 175,
  },
  {
    id: 'passport-35x45',
    label: 'Passport / Visa (35×45 mm)',
    sublabel: '300 DPI • 413×531 px • Under 50 KB',
    width: 413,
    height: 531,
    maxKb: 50,
    mode: 'photo',
    fit: 'cover',
    cleanThreshold: 175,
  },
  {
    id: 'us-visa-2x2',
    label: 'US / Global Visa (2×2")',
    sublabel: 'Square 600×600 px • Under 240 KB',
    width: 600,
    height: 600,
    maxKb: 240,
    mode: 'photo',
    fit: 'cover',
    cleanThreshold: 175,
  },
  {
    id: 'exam-signature',
    label: 'Exam Signature (10–20 KB)',
    sublabel: 'White Background • 300×120 px',
    width: 300,
    height: 120,
    maxKb: 19,
    mode: 'signature',
    fit: 'contain',
    cleanThreshold: 170,
  },
  {
    id: 'signature-transparent',
    label: 'Transparent Signature PNG',
    sublabel: 'Clean Cutout • 500×200 px',
    width: 500,
    height: 200,
    maxKb: 150,
    mode: 'signature-png',
    fit: 'contain',
    cleanThreshold: 170,
  },
];

export interface ExamPhotoOptions {
  width: number;
  height: number;
  maxKb: number;
  mode: PhotoPrepMode;
  fit: FitMode;
  rotation: 0 | 90 | 180 | 270;
  zoom: number;
  offsetX: number; // -100 to 100 (% shift)
  offsetY: number; // -100 to 100 (% shift)
  cleanBackground: boolean;
  cleanThreshold: number; // 110 to 230 luminance threshold
}

export interface ExamPhotoResult {
  bytes: Uint8Array;
  dataUrl: string;
  mimeType: 'image/jpeg' | 'image/png';
  extension: 'jpg' | 'png';
  width: number;
  height: number;
  sizeBytes: number;
  sizeKb: string;
  originalBytes: number;
  qualityUsed: number;
  hitTargetLimit: boolean;
}

function loadImageFromBytes(bytes: Uint8Array): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([bytes.slice(0)]);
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

function canvasToBlob(
  canvas: HTMLCanvasElement,
  mimeType: 'image/jpeg' | 'image/png',
  quality: number
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error('Failed to encode processed image.'));
          return;
        }
        resolve(blob);
      },
      mimeType,
      mimeType === 'image/jpeg' ? quality : undefined
    );
  });
}

function uint8ToDataUrl(bytes: Uint8Array, mimeType: string): string {
  let binary = '';
  const chunkSize = 0x8000;
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, i + chunkSize);
    binary += String.fromCharCode(...slice);
  }
  return `data:${mimeType};base64,${btoa(binary)}`;
}

function renderPreparedCanvas(
  img: HTMLImageElement,
  targetW: number,
  targetH: number,
  options: ExamPhotoOptions
): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(16, Math.round(targetW));
  canvas.height = Math.max(16, Math.round(targetH));
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  const isTransparent = options.mode === 'signature-png';
  if (isTransparent) {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  } else {
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
  }

  const natW = img.naturalWidth || img.width;
  const natH = img.naturalHeight || img.height;
  const rotated = options.rotation === 90 || options.rotation === 270;
  const effW = rotated ? natH : natW;
  const effH = rotated ? natW : natH;

  // Fill background before rotation if white-paper mode
  const baseScale =
    options.fit === 'cover'
      ? Math.max(canvas.width / effW, canvas.height / effH)
      : Math.min(canvas.width / effW, canvas.height / effH);

  const scale = baseScale * Math.max(0.5, Math.min(3, options.zoom || 1));
  const shiftX = ((options.offsetX || 0) / 100) * canvas.width * 0.5;
  const shiftY = ((options.offsetY || 0) / 100) * canvas.height * 0.5;

  ctx.save();
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.translate(canvas.width / 2 + shiftX, canvas.height / 2 + shiftY);
  ctx.rotate((options.rotation * Math.PI) / 180);
  ctx.scale(scale, scale);
  ctx.drawImage(img, -natW / 2, -natH / 2, natW, natH);
  ctx.restore();

  if (options.cleanBackground || options.mode === 'signature' || options.mode === 'signature-png') {
    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const data = imgData.data;
    const thresh = Math.max(80, Math.min(245, options.cleanThreshold));

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 10) {
        if (!isTransparent) {
          data[i] = 255;
          data[i + 1] = 255;
          data[i + 2] = 255;
          data[i + 3] = 255;
        }
        continue;
      }

      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;

      if (lum >= thresh) {
        if (isTransparent) {
          data[i + 3] = 0;
        } else {
          data[i] = 255;
          data[i + 1] = 255;
          data[i + 2] = 255;
          data[i + 3] = 255;
        }
      } else {
        // Soft anti-aliased edge darkening & ink contrast boost
        const ratio = lum / thresh;
        const boost = ratio * ratio * 0.85;
        data[i] = Math.max(0, Math.min(255, Math.round(r * boost)));
        data[i + 1] = Math.max(0, Math.min(255, Math.round(g * boost)));
        data[i + 2] = Math.max(0, Math.min(255, Math.round(b * boost)));
        if (isTransparent) {
          data[i + 3] = Math.max(80, Math.min(255, Math.round(255 * (1 - ratio * 0.35))));
        } else {
          data[i + 3] = 255;
        }
      }
    }
    ctx.putImageData(imgData, 0, 0);
  }

  return canvas;
}

export async function processExamPhoto(
  imageBytes: Uint8Array,
  options: ExamPhotoOptions
): Promise<ExamPhotoResult> {
  const img = await loadImageFromBytes(imageBytes);
  const targetW = Math.max(32, Math.min(2400, Math.round(options.width)));
  const targetH = Math.max(32, Math.min(2400, Math.round(options.height)));
  const isTransparent = options.mode === 'signature-png';
  const mimeType: 'image/jpeg' | 'image/png' = isTransparent ? 'image/png' : 'image/jpeg';
  const extension: 'jpg' | 'png' = isTransparent ? 'png' : 'jpg';

  // Use 1000-byte conservative KB budget (-300B safety buffer) so both 1000B and 1024B portals accept it
  const maxBytes = Math.max(2048, Math.round(options.maxKb * 1000 - 300));

  if (isTransparent) {
    const canvas = renderPreparedCanvas(img, targetW, targetH, options);
    const blob = await canvasToBlob(canvas, 'image/png', 1);
    const bytes = new Uint8Array(await blob.arrayBuffer());
    return {
      bytes,
      dataUrl: uint8ToDataUrl(bytes, 'image/png'),
      mimeType: 'image/png',
      extension: 'png',
      width: canvas.width,
      height: canvas.height,
      sizeBytes: bytes.byteLength,
      sizeKb: (bytes.byteLength / 1024).toFixed(1),
      originalBytes: imageBytes.byteLength,
      qualityUsed: 100,
      hitTargetLimit: bytes.byteLength <= options.maxKb * 1024,
    };
  }

  // Binary search JPEG quality at exact requested dimensions first
  let curW = targetW;
  let curH = targetH;
  let bestBlob: Blob | null = null;
  let bestQuality = 0.92;
  let hitTarget = false;

  for (let pass = 0; pass < 4; pass++) {
    const canvas = renderPreparedCanvas(img, curW, curH, options);
    const highBlob = await canvasToBlob(canvas, 'image/jpeg', 0.94);

    if (highBlob.size <= maxBytes) {
      bestBlob = highBlob;
      bestQuality = 0.94;
      hitTarget = true;
      break;
    }

    const lowQ = 0.14;
    const lowBlob = await canvasToBlob(canvas, 'image/jpeg', lowQ);

    if (lowBlob.size <= maxBytes) {
      let lo = lowQ;
      let hi = 0.94;
      let stepBest = lowBlob;
      let stepQ = lowQ;

      for (let iter = 0; iter < 10; iter++) {
        const mid = (lo + hi) / 2;
        const probe = await canvasToBlob(canvas, 'image/jpeg', mid);
        if (probe.size <= maxBytes) {
          stepBest = probe;
          stepQ = mid;
          lo = mid;
        } else {
          hi = mid;
        }
      }

      bestBlob = stepBest;
      bestQuality = stepQ;
      hitTarget = true;
      break;
    }

    bestBlob = lowBlob;
    bestQuality = lowQ;
    if (Math.max(curW, curH) <= 64) break;
    curW = Math.max(48, Math.round(curW * 0.8));
    curH = Math.max(48, Math.round(curH * 0.8));
  }

  if (!bestBlob) {
    throw new Error('Could not generate processed image.');
  }

  const outBytes = new Uint8Array(await bestBlob.arrayBuffer());
  return {
    bytes: outBytes,
    dataUrl: uint8ToDataUrl(outBytes, 'image/jpeg'),
    mimeType: 'image/jpeg',
    extension: 'jpg',
    width: curW,
    height: curH,
    sizeBytes: outBytes.byteLength,
    sizeKb: (outBytes.byteLength / 1024).toFixed(1),
    originalBytes: imageBytes.byteLength,
    qualityUsed: Math.round(bestQuality * 100),
    hitTargetLimit: hitTarget,
  };
}

export async function generatePrintablePhotoSheet(
  photoDataUrl: string,
  format: 'jpg' | 'pdf'
): Promise<Uint8Array> {
  // 4x6 inch printable sheet at 300 DPI = 1800 x 1200 landscape
  const sheetW = 1800;
  const sheetH = 1200;

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error('Could not load processed photo for sheet.'));
    el.src = photoDataUrl;
  });

  const canvas = document.createElement('canvas');
  canvas.width = sheetW;
  canvas.height = sheetH;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, sheetW, sheetH);

  // Tile 8 copies (4 cols x 2 rows) preserving photo aspect ratio inside each cell
  const cols = 4;
  const rows = 2;
  const outerMargin = 60;
  const gap = 36;
  const cellW = Math.floor((sheetW - outerMargin * 2 - gap * (cols - 1)) / cols);
  const cellH = Math.floor((sheetH - outerMargin * 2 - gap * (rows - 1)) / rows);

  const scale = Math.min(cellW / img.width, cellH / img.height);
  const drawW = Math.round(img.width * scale);
  const drawH = Math.round(img.height * scale);

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const cellX = outerMargin + c * (cellW + gap);
      const cellY = outerMargin + r * (cellH + gap);
      const dx = cellX + Math.round((cellW - drawW) / 2);
      const dy = cellY + Math.round((cellH - drawH) / 2);

      ctx.drawImage(img, dx, dy, drawW, drawH);
      // Light dashed cut guide border
      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 2;
      ctx.strokeRect(dx, dy, drawW, drawH);
    }
  }

  const jpgBlob = await canvasToBlob(canvas, 'image/jpeg', 0.94);
  const jpgBytes = new Uint8Array(await jpgBlob.arrayBuffer());

  if (format === 'jpg') {
    return jpgBytes;
  }

  // Embed 4x6 inch landscape page (432 x 288 PDF points)
  const pdfDoc = await PDFDocument.create();
  const page = pdfDoc.addPage([432, 288]);
  const embedded = await pdfDoc.embedJpg(jpgBytes);
  page.drawImage(embedded, { x: 0, y: 0, width: 432, height: 288 });
  return await pdfDoc.save();
}
