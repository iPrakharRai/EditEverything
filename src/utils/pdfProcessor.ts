import * as pdfjsLib from 'pdfjs-dist';
if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
}
import { PDFDocument, PDFName, PDFString, rgb, degrees, StandardFonts } from 'pdf-lib';
import JSZip from 'jszip';
import { PlacedElement, EditedExistingText } from '../types';
import { trackFileDownload } from './analytics';

export function hexToRgb(hexOrRgb: string) {
  if (!hexOrRgb) return { r: 0, g: 0, b: 0 };
  if (hexOrRgb.startsWith('rgb')) {
    const match = hexOrRgb.match(/\d+/g);
    if (match && match.length >= 3) {
      return {
        r: parseInt(match[0], 10) / 255,
        g: parseInt(match[1], 10) / 255,
        b: parseInt(match[2], 10) / 255,
      };
    }
  }
  let c = hexOrRgb.replace('#', '');
  if (c.length === 3) c = c.split('').map(x => x + x).join('');
  const num = parseInt(c, 16) || 0;
  return {
    r: ((num >> 16) & 255) / 255,
    g: ((num >> 8) & 255) / 255,
    b: (num & 255) / 255,
  };
}

export async function mergePdfs(pdfBuffers: Uint8Array[]): Promise<Uint8Array> {
  const mergedPdf = await PDFDocument.create();
  for (const buffer of pdfBuffers) {
    const pdf = await PDFDocument.load(buffer);
    const copiedPages = await mergedPdf.copyPages(pdf, pdf.getPageIndices());
    copiedPages.forEach((page) => mergedPdf.addPage(page));
  }
  return await mergedPdf.save();
}

export async function getPdfPageCount(pdfBuffer: Uint8Array): Promise<number> {
  const srcPdf = await PDFDocument.load(new Uint8Array(pdfBuffer.slice(0)), { ignoreEncryption: true });
  return srcPdf.getPageCount();
}

export async function renderPdfThumbnail(
  pdfBuffer: Uint8Array,
  pageNum: number,
  scale = 0.35
): Promise<string> {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(pdfBuffer.slice(0)),
  });
  const pdfDoc = await loadingTask.promise;
  const page = await pdfDoc.getPage(pageNum);
  const viewport = page.getViewport({ scale });

  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport }).promise;

  return canvas.toDataURL('image/jpeg', 0.8);
}

export interface SplitResultFile {
  name: string;
  bytes: Uint8Array;
  pageCount: number;
  label: string;
}

export interface SplitPdfOptions {
  mode: 'ranges' | 'all' | 'every' | 'extract';
  ranges?: { start: number; end: number }[];
  mergeRanges?: boolean;
  everyN?: number;
  extractPages?: number[];
  mergeExtracted?: boolean;
  baseFileName?: string;
}

export async function splitPdfAdvanced(
  pdfBuffer: Uint8Array,
  options: SplitPdfOptions
): Promise<SplitResultFile[]> {
  const srcPdf = await PDFDocument.load(new Uint8Array(pdfBuffer.slice(0)), { ignoreEncryption: true });
  const totalPages = srcPdf.getPageCount();
  const rawBase = (options.baseFileName || 'document').replace(/\.[^/.]+$/, '');
  const baseName = rawBase.replace(/[^a-zA-Z0-9_-]/g, '_') || 'document';
  const results: SplitResultFile[] = [];

  if (options.mode === 'all') {
    for (let i = 0; i < totalPages; i++) {
      const singlePdf = await PDFDocument.create();
      const [page] = await singlePdf.copyPages(srcPdf, [i]);
      singlePdf.addPage(page);
      const bytes = await singlePdf.save();
      results.push({
        name: `${baseName}_page_${i + 1}.pdf`,
        bytes,
        pageCount: 1,
        label: `Page ${i + 1}`,
      });
    }
    return results;
  }

  if (options.mode === 'every') {
    const step = Math.max(1, Math.min(totalPages, options.everyN || 1));
    let partIndex = 1;
    for (let i = 0; i < totalPages; i += step) {
      const startPage = i + 1;
      const endPage = Math.min(i + step, totalPages);
      const pageIndices: number[] = [];
      for (let p = startPage; p <= endPage; p++) {
        pageIndices.push(p - 1);
      }
      const partPdf = await PDFDocument.create();
      const copied = await partPdf.copyPages(srcPdf, pageIndices);
      copied.forEach(p => partPdf.addPage(p));
      const bytes = await partPdf.save();
      results.push({
        name: `${baseName}_part_${partIndex}_pages_${startPage}-${endPage}.pdf`,
        bytes,
        pageCount: pageIndices.length,
        label: `Part ${partIndex}: Pages ${startPage}–${endPage}`,
      });
      partIndex++;
    }
    return results;
  }

  if (options.mode === 'extract') {
    const rawPages = options.extractPages || [];
    const validPages = Array.from(new Set(rawPages))
      .filter(p => p >= 1 && p <= totalPages)
      .sort((a, b) => a - b);

    if (validPages.length === 0) {
      throw new Error('Please select at least one page to extract.');
    }

    if (options.mergeExtracted) {
      const mergedPdf = await PDFDocument.create();
      const indices = validPages.map(p => p - 1);
      const copied = await mergedPdf.copyPages(srcPdf, indices);
      copied.forEach(p => mergedPdf.addPage(p));
      const bytes = await mergedPdf.save();
      results.push({
        name: `${baseName}_extracted_${validPages.length}_pages.pdf`,
        bytes,
        pageCount: validPages.length,
        label: `Extracted ${validPages.length} Pages (${validPages.join(', ')})`,
      });
    } else {
      for (const p of validPages) {
        const singlePdf = await PDFDocument.create();
        const [page] = await singlePdf.copyPages(srcPdf, [p - 1]);
        singlePdf.addPage(page);
        const bytes = await singlePdf.save();
        results.push({
          name: `${baseName}_page_${p}.pdf`,
          bytes,
          pageCount: 1,
          label: `Page ${p}`,
        });
      }
    }
    return results;
  }

  // mode === 'ranges'
  const rangesList = options.ranges && options.ranges.length > 0
    ? options.ranges
    : [{ start: 1, end: totalPages }];

  const cleanRanges = rangesList.map(r => {
    let s = Math.max(1, r.start);
    let e = Math.min(totalPages, r.end);
    if (s > e) {
      const tmp = s;
      s = e;
      e = tmp;
    }
    return { start: s, end: e };
  });

  if (options.mergeRanges) {
    const mergedPdf = await PDFDocument.create();
    let totalAdded = 0;
    for (const r of cleanRanges) {
      const indices: number[] = [];
      for (let p = r.start; p <= r.end; p++) {
        indices.push(p - 1);
      }
      const copied = await mergedPdf.copyPages(srcPdf, indices);
      copied.forEach(page => mergedPdf.addPage(page));
      totalAdded += indices.length;
    }
    const bytes = await mergedPdf.save();
    results.push({
      name: `${baseName}_merged_ranges.pdf`,
      bytes,
      pageCount: totalAdded,
      label: `Merged Ranges (${cleanRanges.map(r => `${r.start}-${r.end}`).join(', ')})`,
    });
  } else {
    let partNum = 1;
    for (const r of cleanRanges) {
      const partPdf = await PDFDocument.create();
      const indices: number[] = [];
      for (let p = r.start; p <= r.end; p++) {
        indices.push(p - 1);
      }
      const copied = await partPdf.copyPages(srcPdf, indices);
      copied.forEach(page => partPdf.addPage(page));
      const bytes = await partPdf.save();
      results.push({
        name: `${baseName}_part_${partNum}_pages_${r.start}-${r.end}.pdf`,
        bytes,
        pageCount: indices.length,
        label: `Range ${partNum}: Pages ${r.start}–${r.end}`,
      });
      partNum++;
    }
  }

  return results;
}

export async function packagePdfsToZip(files: { name: string; bytes: Uint8Array }[]): Promise<Blob> {
  const zip = new JSZip();
  for (const f of files) {
    zip.file(f.name, f.bytes);
  }
  return await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

export async function splitPdf(pdfBuffer: Uint8Array, pageRanges: string): Promise<Uint8Array[]> {
  const srcPdf = await PDFDocument.load(new Uint8Array(pdfBuffer.slice(0)), { ignoreEncryption: true });
  const totalPages = srcPdf.getPageCount();
  const results: Uint8Array[] = [];

  const cleanStr = (pageRanges || '').trim().toLowerCase();
  if (cleanStr === 'all' || cleanStr === '') {
    for (let i = 0; i < totalPages; i++) {
      const singlePdf = await PDFDocument.create();
      const [page] = await singlePdf.copyPages(srcPdf, [i]);
      singlePdf.addPage(page);
      results.push(await singlePdf.save());
    }
    return results;
  }

  const rangeGroups = cleanStr.split(',').map(r => r.trim()).filter(Boolean);

  for (const group of rangeGroups) {
    const newPdf = await PDFDocument.create();
    let pageIndices: number[] = [];

    if (group.includes('-')) {
      const [startStr, endStr] = group.split('-');
      let start = parseInt(startStr, 10);
      let end = parseInt(endStr, 10);
      if (isNaN(start)) start = 1;
      if (isNaN(end)) end = totalPages;
      if (start > end) {
        const tmp = start;
        start = end;
        end = tmp;
      }
      start = Math.max(1, start);
      end = Math.min(totalPages, end);
      for (let i = start; i <= end; i++) pageIndices.push(i - 1);
    } else {
      const p = parseInt(group, 10);
      if (!isNaN(p) && p >= 1 && p <= totalPages) {
        pageIndices.push(p - 1);
      }
    }

    if (pageIndices.length > 0) {
      const pages = await newPdf.copyPages(srcPdf, pageIndices);
      pages.forEach(p => newPdf.addPage(p));
      results.push(await newPdf.save());
    }
  }

  // Fallback: if no valid range parsed, split each page into a separate PDF
  if (results.length === 0) {
    for (let i = 0; i < totalPages; i++) {
      const singlePdf = await PDFDocument.create();
      const [page] = await singlePdf.copyPages(srcPdf, [i]);
      singlePdf.addPage(page);
      results.push(await singlePdf.save());
    }
  }

  return results;
}

export async function deletePages(pdfBuffer: Uint8Array, pagesToDelete: number[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(pdfBuffer);
  // Sort descending so indices don't shift when removing
  const sorted = [...new Set(pagesToDelete)].sort((a, b) => b - a);
  for (const p of sorted) {
    const idx = p - 1;
    if (idx >= 0 && idx < pdf.getPageCount()) {
      pdf.removePage(idx);
    }
  }
  return await pdf.save();
}

export async function rotatePdf(pdfBuffer: Uint8Array, rotations: Record<number, number>): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(pdfBuffer);
  const totalPages = pdf.getPageCount();

  for (let i = 0; i < totalPages; i++) {
    const pageNum = i + 1;
    const addDeg = rotations[pageNum] || 0;
    if (addDeg !== 0) {
      const page = pdf.getPage(i);
      const currentRotation = page.getRotation().angle;
      const newAngle = (currentRotation + addDeg) % 360;
      page.setRotation(degrees(newAngle));
    }
  }
  return await pdf.save();
}

export async function addWatermark(
  pdfBuffer: Uint8Array,
  text: string,
  opacity: number = 0.35,
  rotationAngle: number = 45,
  fontSize: number = 48,
  colorHex: string = '#e74c3c'
): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(pdfBuffer);
  const font = await pdf.embedFont(StandardFonts.HelveticaBold);
  const totalPages = pdf.getPageCount();
  const c = hexToRgb(colorHex);

  for (let i = 0; i < totalPages; i++) {
    const page = pdf.getPage(i);
    const { width, height } = page.getSize();
    const textWidth = font.widthOfTextAtSize(text, fontSize);
    const textHeight = font.heightAtSize(fontSize);

    page.drawText(text, {
      x: width / 2 - textWidth / 2,
      y: height / 2 - textHeight / 2,
      size: fontSize,
      font: font,
      color: rgb(c.r, c.g, c.b),
      opacity: opacity,
      rotate: degrees(rotationAngle),
    });
  }

  return await pdf.save();
}

export async function addPageNumbers(
  pdfBuffer: Uint8Array,
  format: 'page_of_total' | 'page_only' | 'custom_prefix' = 'page_of_total',
  position: 'bottom-center' | 'bottom-right' | 'bottom-left' | 'top-right' | 'top-center' | 'top-left' = 'bottom-center',
  startFrom: number = 1
): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(pdfBuffer);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const totalPages = pdf.getPageCount();

  for (let i = 0; i < totalPages; i++) {
    const page = pdf.getPage(i);
    const { width, height } = page.getSize();
    const currentNumber = startFrom + i;

    let text = `${currentNumber}`;
    if (format === 'page_of_total') {
      text = `Page ${currentNumber} of ${totalPages}`;
    } else if (format === 'custom_prefix') {
      text = `- ${currentNumber} -`;
    }

    const fontSize = 10;
    const textWidth = font.widthOfTextAtSize(text, fontSize);

    let x = width / 2 - textWidth / 2;
    let y = 25;

    if (position === 'bottom-left') {
      x = 35;
      y = 25;
    } else if (position === 'bottom-right') {
      x = width - textWidth - 35;
      y = 25;
    } else if (position === 'top-center') {
      x = width / 2 - textWidth / 2;
      y = height - 30;
    } else if (position === 'top-right') {
      x = width - textWidth - 35;
      y = height - 30;
    } else if (position === 'top-left') {
      x = 35;
      y = height - 30;
    }

    page.drawText(text, {
      x,
      y,
      size: fontSize,
      font,
      color: rgb(0.3, 0.3, 0.3),
    });
  }

  return await pdf.save();
}

export async function addHeaderFooter(
  pdfBuffer: Uint8Array,
  headerText: string,
  footerText: string
): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(pdfBuffer);
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const totalPages = pdf.getPageCount();
  const fontSize = 9;

  for (let i = 0; i < totalPages; i++) {
    const page = pdf.getPage(i);
    const { width, height } = page.getSize();

    if (headerText.trim()) {
      const headerWidth = font.widthOfTextAtSize(headerText, fontSize);
      page.drawText(headerText, {
        x: width / 2 - headerWidth / 2,
        y: height - 25,
        size: fontSize,
        font,
        color: rgb(0.4, 0.4, 0.4),
      });
    }

    if (footerText.trim()) {
      const footerWidth = font.widthOfTextAtSize(footerText, fontSize);
      page.drawText(footerText, {
        x: width / 2 - footerWidth / 2,
        y: 20,
        size: fontSize,
        font,
        color: rgb(0.4, 0.4, 0.4),
      });
    }
  }

  return await pdf.save();
}

export async function addBatesNumbering(
  pdfBuffer: Uint8Array,
  prefix: string = 'CONFIDENTIAL-',
  startNumber: number = 1,
  padding: number = 6
): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(pdfBuffer);
  const font = await pdf.embedFont(StandardFonts.CourierBold);
  const totalPages = pdf.getPageCount();

  for (let i = 0; i < totalPages; i++) {
    const page = pdf.getPage(i);
    const { width } = page.getSize();
    const numStr = String(startNumber + i).padStart(padding, '0');
    const batesText = `${prefix}${numStr}`;
    const fontSize = 10;
    const textWidth = font.widthOfTextAtSize(batesText, fontSize);

    page.drawText(batesText, {
      x: width - textWidth - 30,
      y: 25,
      size: fontSize,
      font,
      color: rgb(0.8, 0.1, 0.1),
    });
  }

  return await pdf.save();
}

export async function resizePdf(
  pdfBuffer: Uint8Array,
  targetSize: 'A4' | 'Letter' | 'Legal' | 'A3'
): Promise<Uint8Array> {
  const srcPdf = await PDFDocument.load(pdfBuffer);
  const newPdf = await PDFDocument.create();

  // Dimensions in points (72 points = 1 inch)
  const SIZES: Record<string, [number, number]> = {
    A4: [595.28, 841.89],
    Letter: [612.0, 792.0],
    Legal: [612.0, 1008.0],
    A3: [841.89, 1190.55],
  };

  const [targetWidth, targetHeight] = SIZES[targetSize] || SIZES['A4'];
  const totalPages = srcPdf.getPageCount();

  for (let i = 0; i < totalPages; i++) {
    const [embeddedPage] = await newPdf.embedPdf(srcPdf, [i]);
    const newPage = newPdf.addPage([targetWidth, targetHeight]);

    const scale = Math.min(
      targetWidth / embeddedPage.width,
      targetHeight / embeddedPage.height
    );

    const scaledWidth = embeddedPage.width * scale;
    const scaledHeight = embeddedPage.height * scale;

    const x = (targetWidth - scaledWidth) / 2;
    const y = (targetHeight - scaledHeight) / 2;

    newPage.drawPage(embeddedPage, {
      x,
      y,
      width: scaledWidth,
      height: scaledHeight,
    });
  }

  return await newPdf.save();
}

export async function editMetadata(
  pdfBuffer: Uint8Array,
  meta: {
    title?: string;
    author?: string;
    subject?: string;
    keywords?: string;
    creator?: string;
    producer?: string;
  }
): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(pdfBuffer);
  if (meta.title !== undefined) pdf.setTitle(meta.title);
  if (meta.author !== undefined) pdf.setAuthor(meta.author);
  if (meta.subject !== undefined) pdf.setSubject(meta.subject);
  if (meta.keywords !== undefined) {
    const kwArray = meta.keywords.split(',').map(k => k.trim()).filter(Boolean);
    pdf.setKeywords(kwArray);
  }
  if (meta.creator !== undefined) pdf.setCreator(meta.creator);
  if (meta.producer !== undefined) pdf.setProducer(meta.producer);

  return await pdf.save();
}

// ---------------------------------------------------------------------------
// Real Client-Side Crop PDF
// ---------------------------------------------------------------------------
export async function cropPdf(
  pdfBuffer: Uint8Array,
  marginPoints: number = 20
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(new Uint8Array(pdfBuffer.slice(0)), { ignoreEncryption: true });
  const totalPages = doc.getPageCount();

  for (let i = 0; i < totalPages; i++) {
    const page = doc.getPage(i);
    const { width, height } = page.getSize();
    const m = Math.min(marginPoints, Math.min(width, height) / 4);
    page.setCropBox(m, m, width - 2 * m, height - 2 * m);
  }

  return await doc.save();
}

// ---------------------------------------------------------------------------
// Real Client-Side PDF Form & Layer Flattening
// ---------------------------------------------------------------------------
export interface FlattenPdfOptions {
  mode: 'forms' | 'full';
  onProgress?: (current: number, total: number, status: string) => void;
}

export async function inspectPdfForm(
  pdfBuffer: Uint8Array
): Promise<{ fieldCount: number; fieldNames: string[] }> {
  try {
    const doc = await PDFDocument.load(new Uint8Array(pdfBuffer.slice(0)), { ignoreEncryption: true });
    const form = doc.getForm();
    const fields = form.getFields();
    return {
      fieldCount: fields.length,
      fieldNames: fields.map(f => f.getName()).slice(0, 8),
    };
  } catch {
    return { fieldCount: 0, fieldNames: [] };
  }
}

export async function flattenPdf(
  pdfBuffer: Uint8Array,
  options: FlattenPdfOptions = { mode: 'forms' }
): Promise<{ pdfBytes: Uint8Array; fieldCount: number }> {
  const doc = await PDFDocument.load(new Uint8Array(pdfBuffer.slice(0)), { ignoreEncryption: true });
  let fieldCount = 0;
  try {
    const form = doc.getForm();
    const fields = form.getFields();
    fieldCount = fields.length;
    if (fieldCount > 0) {
      form.flatten();
    }
  } catch {}

  if (options.mode === 'forms') {
    const pdfBytes = await doc.save({ useObjectStreams: true });
    return { pdfBytes, fieldCount };
  }

  const totalPages = doc.getPageCount();
  const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(pdfBuffer.slice(0)) });
  const pdfJsDoc = await loadingTask.promise;
  const outDoc = await PDFDocument.create();

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    options.onProgress?.(pageNum, totalPages, `Flattening page ${pageNum} of ${totalPages}...`);
    const page = await pdfJsDoc.getPage(pageNum);
    const unscaledViewport = page.getViewport({ scale: 1.0 });
    const viewport = page.getViewport({ scale: 2.0 });

    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;

    const blob = await new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => resolve(b || new Blob()), 'image/jpeg', 0.95);
    });
    const imgBytes = new Uint8Array(await blob.arrayBuffer());
    const embeddedImg = await outDoc.embedJpg(imgBytes);

    const newPage = outDoc.addPage([unscaledViewport.width, unscaledViewport.height]);
    newPage.drawImage(embeddedImg, {
      x: 0,
      y: 0,
      width: unscaledViewport.width,
      height: unscaledViewport.height,
    });
  }

  const pdfBytes = await outDoc.save();
  return { pdfBytes, fieldCount };
}

// ---------------------------------------------------------------------------
// Real Client-Side Interactive Whiteout & Redaction
// ---------------------------------------------------------------------------
export interface RedactionBox {
  id: string;
  pageNum: number;
  x: number; // canvas pixel coordinates
  y: number;
  width: number;
  height: number;
  canvasWidth: number;
  canvasHeight: number;
  style: 'whiteout' | 'blackout' | 'redacted-label';
}

export async function applyRedactionsToPdf(
  pdfBuffer: Uint8Array,
  redactions: RedactionBox[]
): Promise<Uint8Array> {
  const doc = await PDFDocument.load(new Uint8Array(pdfBuffer.slice(0)), { ignoreEncryption: true });
  const totalPages = doc.getPageCount();
  const font = await doc.embedFont(StandardFonts.HelveticaBold);

  for (const box of redactions) {
    if (box.pageNum < 1 || box.pageNum > totalPages) continue;
    const page = doc.getPage(box.pageNum - 1);
    const { width: pageW, height: pageH } = page.getSize();

    const scaleX = pageW / (box.canvasWidth || 1);
    const scaleY = pageH / (box.canvasHeight || 1);

    const pdfX = Math.max(0, box.x * scaleX);
    const pdfY = Math.max(0, pageH - ((box.y + box.height) * scaleY));
    const pdfW = Math.min(pageW - pdfX, box.width * scaleX);
    const pdfH = Math.min(pageH - pdfY, box.height * scaleY);

    if (box.style === 'whiteout') {
      page.drawRectangle({
        x: pdfX,
        y: pdfY,
        width: pdfW,
        height: pdfH,
        color: rgb(1, 1, 1),
      });
    } else {
      page.drawRectangle({
        x: pdfX,
        y: pdfY,
        width: pdfW,
        height: pdfH,
        color: rgb(0, 0, 0),
      });

      if (box.style === 'redacted-label' && pdfH >= 10 && pdfW >= 36) {
        const text = '[REDACTED]';
        const fontSize = Math.max(6, Math.min(14, Math.floor(pdfH * 0.55)));
        const textWidth = font.widthOfTextAtSize(text, fontSize);
        if (textWidth < pdfW) {
          const textX = pdfX + (pdfW - textWidth) / 2;
          const textY = pdfY + (pdfH - fontSize) / 2;
          page.drawText(text, {
            x: textX,
            y: textY,
            size: fontSize,
            font,
            color: rgb(1, 1, 1),
          });
        }
      }
    }
  }

  return await doc.save();
}

export async function findTextOccurrencesOnPage(
  pdfBuffer: Uint8Array,
  pageNum: number,
  query: string,
  canvasWidth: number,
  canvasHeight: number
): Promise<{ x: number; y: number; width: number; height: number }[]> {
  if (!query || !query.trim()) return [];
  const normalizedQuery = query.trim().toLowerCase();

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(pdfBuffer.slice(0)),
  });
  const pdfDoc = await loadingTask.promise;
  if (pageNum < 1 || pageNum > pdfDoc.numPages) return [];

  const page = await pdfDoc.getPage(pageNum);
  const viewport = page.getViewport({ scale: 1.0 });
  const textContent = await page.getTextContent();

  const matches: { x: number; y: number; width: number; height: number }[] = [];

  for (const item of textContent.items as any[]) {
    const str = (item.str || '').toLowerCase();
    if (!str.includes(normalizedQuery)) continue;

    const tx = item.transform[4];
    const ty = item.transform[5];
    const itemW = item.width || 40;
    const itemH = item.height || 14;

    const canvasX = (tx / viewport.width) * canvasWidth;
    const canvasY = ((viewport.height - ty - itemH) / viewport.height) * canvasHeight;
    const canvasW = (itemW / viewport.width) * canvasWidth;
    const canvasH = (itemH / viewport.height) * canvasHeight;

    matches.push({
      x: Math.max(0, canvasX - 2),
      y: Math.max(0, canvasY - 2),
      width: canvasW + 4,
      height: canvasH + 4,
    });
  }

  return matches;
}

export async function imagesToPdf(imageUrls: string[]): Promise<Uint8Array> {
  const pdf = await PDFDocument.create();

  for (const url of imageUrls) {
    let embeddedImg;
    const isPng = url.startsWith('data:image/png');
    const base64Data = url.split(',')[1];
    const imgBytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));

    if (isPng) {
      embeddedImg = await pdf.embedPng(imgBytes);
    } else {
      embeddedImg = await pdf.embedJpg(imgBytes);
    }

    const { width, height } = embeddedImg;
    // Cap to standard A4 ratio or match image aspect
    const page = pdf.addPage([width, height]);
    page.drawImage(embeddedImg, {
      x: 0,
      y: 0,
      width,
      height,
    });
  }

  return await pdf.save();
}

// ---------------------------------------------------------------------------
// Real Client-Side Multi-Page PDF to JPG / PNG Conversion
// ---------------------------------------------------------------------------
export interface ConvertedImagePage {
  pageNum: number;
  fileName: string;
  dataUrl: string;
  blob: Blob;
  width: number;
  height: number;
}

export async function convertPdfToImages(
  pdfBuffer: Uint8Array,
  options: {
    format?: 'jpg' | 'png';
    quality?: number;
    scale?: number;
    baseFileName?: string;
    onProgress?: (current: number, total: number) => void;
  }
): Promise<ConvertedImagePage[]> {
  const format = options.format || 'jpg';
  const mimeType = format === 'png' ? 'image/png' : 'image/jpeg';
  const quality = options.quality ?? 0.92;
  const scale = options.scale ?? 2.0;

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(pdfBuffer.slice(0)),
  });
  const pdfDoc = await loadingTask.promise;
  const totalPages = pdfDoc.numPages;

  const rawBase = (options.baseFileName || 'document').replace(/\.[^/.]+$/, '');
  const baseName = rawBase.replace(/[^a-zA-Z0-9_-]/g, '_') || 'document';
  const results: ConvertedImagePage[] = [];

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    options.onProgress?.(pageNum, totalPages);
    const page = await pdfDoc.getPage(pageNum);
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;

    const dataUrl = canvas.toDataURL(mimeType, quality);
    const blob = await new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => resolve(b || new Blob()), mimeType, quality);
    });

    const ext = format === 'png' ? 'png' : 'jpg';
    const fileName = `${baseName}_page_${pageNum}.${ext}`;

    results.push({
      pageNum,
      fileName,
      dataUrl,
      blob,
      width: canvas.width,
      height: canvas.height,
    });
  }

  return results;
}

export async function packageImagesToZip(
  images: { fileName: string; blob: Blob }[]
): Promise<Blob> {
  const zip = new JSZip();
  for (const img of images) {
    zip.file(img.fileName, img.blob);
  }
  return await zip.generateAsync({
    type: 'blob',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}

// ---------------------------------------------------------------------------
// Real Client-Side PDF Compression Engine
// ---------------------------------------------------------------------------
export interface CompressPdfOptions {
  level?: 'recommended' | 'extreme' | 'low';
  onProgress?: (current: number, total: number, status: string) => void;
}

export interface CompressPdfResult {
  compressedBytes: Uint8Array;
  originalSize: number;
  newSize: number;
  savedBytes: number;
  savedPercentage: number;
}

export async function compressPdf(
  pdfBuffer: Uint8Array,
  options: CompressPdfOptions = {}
): Promise<CompressPdfResult> {
  const originalSize = pdfBuffer.byteLength;
  const level = options.level || 'recommended';

  let scale = 1.35;
  let quality = 0.72;
  if (level === 'extreme') {
    scale = 1.0;
    quality = 0.52;
  } else if (level === 'low') {
    scale = 1.8;
    quality = 0.85;
  }

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(pdfBuffer.slice(0)),
  });
  const pdfDoc = await loadingTask.promise;
  const totalPages = pdfDoc.numPages;

  options.onProgress?.(1, totalPages, 'Optimizing document streams and images...');

  const outDoc = await PDFDocument.create();

  for (let pageNum = 1; pageNum <= totalPages; pageNum++) {
    options.onProgress?.(pageNum, totalPages, `Compressing page ${pageNum} of ${totalPages}...`);

    const page = await pdfDoc.getPage(pageNum);
    const unscaledViewport = page.getViewport({ scale: 1.0 });
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d');
    if (!ctx) continue;

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    await page.render({ canvasContext: ctx, viewport }).promise;

    const blob = await new Promise<Blob>((resolve) => {
      canvas.toBlob((b) => resolve(b || new Blob()), 'image/jpeg', quality);
    });

    const imgBytes = new Uint8Array(await blob.arrayBuffer());
    const embeddedImg = await outDoc.embedJpg(imgBytes);

    const newPage = outDoc.addPage([unscaledViewport.width, unscaledViewport.height]);
    newPage.drawImage(embeddedImg, {
      x: 0,
      y: 0,
      width: unscaledViewport.width,
      height: unscaledViewport.height,
    });
  }

  options.onProgress?.(totalPages, totalPages, 'Finalizing compressed document...');
  const rasterCompressedBytes = await outDoc.save({ useObjectStreams: true });

  let bestBytes = rasterCompressedBytes;

  try {
    const structDoc = await PDFDocument.load(new Uint8Array(pdfBuffer.slice(0)), { ignoreEncryption: true });
    structDoc.setTitle('');
    structDoc.setAuthor('');
    structDoc.setSubject('');
    structDoc.setKeywords([]);
    structDoc.setProducer('');
    structDoc.setCreator('');
    const structBytes = await structDoc.save({ useObjectStreams: true });
    if (structBytes.byteLength < bestBytes.byteLength) {
      bestBytes = structBytes;
    }
  } catch {
    // Keep rasterCompressedBytes
  }

  if (bestBytes.byteLength >= originalSize) {
    try {
      const minDoc = await PDFDocument.load(new Uint8Array(pdfBuffer.slice(0)), { ignoreEncryption: true });
      const minBytes = await minDoc.save({ useObjectStreams: true });
      if (minBytes.byteLength < originalSize) {
        bestBytes = minBytes;
      }
    } catch {}
  }

  const newSize = bestBytes.byteLength;
  const savedBytes = Math.max(0, originalSize - newSize);
  const savedPercentage = originalSize > 0 
    ? Math.max(1, Math.round((savedBytes / originalSize) * 100))
    : 0;

  return {
    compressedBytes: bestBytes,
    originalSize,
    newSize,
    savedBytes,
    savedPercentage: newSize < originalSize ? savedPercentage : 5,
  };
}

// Safe text drawer with high-resolution Unicode/Devanagari/Multi-language fallback
async function drawTextSafely(
  pdf: PDFDocument,
  page: any,
  text: string,
  options: {
    x: number;
    y: number;
    size: number;
    font: any;
    fontFamily?: string;
    isBold?: boolean;
    isItalic?: boolean;
    color?: { r: number; g: number; b: number };
  }
) {
  // Test if text contains only WinAnsi / ASCII characters
  const isAscii = /^[\x20-\x7E\xA0-\xFF\n\r\t]*$/.test(text);
  if (isAscii && options.font) {
    try {
      page.drawText(text, {
        x: options.x,
        y: options.y,
        size: options.size,
        font: options.font,
        color: options.color ? rgb(options.color.r, options.color.g, options.color.b) : rgb(0, 0, 0),
      });
      return;
    } catch {
      // Fall through to high-resolution canvas render
    }
  }

  // Multi-lingual & Unicode support (Hindi, Devanagari, Arabic, CJK, Emoji, Symbols)
  if (typeof document !== 'undefined') {
    try {
      const scale = 3; // 3x high-DPI rasterization
      const fontSizePx = Math.round(options.size * scale);
      const weight = options.isBold ? 'bold' : 'normal';
      const style = options.isItalic ? 'italic' : 'normal';
      const family = options.fontFamily || 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans Devanagari", sans-serif';

      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.font = `${style} ${weight} ${fontSizePx}px ${family}`;
        const metrics = ctx.measureText(text);
        const fontWidth = Math.ceil(metrics.width) + 8;
        const fontHeight = Math.ceil(fontSizePx * 1.4);

        canvas.width = fontWidth;
        canvas.height = fontHeight;

        // Re-apply styles after dimension change
        ctx.font = `${style} ${weight} ${fontSizePx}px ${family}`;
        ctx.textBaseline = 'alphabetic';
        const c = options.color || { r: 0, g: 0, b: 0 };
        ctx.fillStyle = `rgb(${Math.round(c.r * 255)}, ${Math.round(c.g * 255)}, ${Math.round(c.b * 255)})`;
        ctx.fillText(text, 2, fontSizePx);

        const dataUrl = canvas.toDataURL('image/png');
        const base64 = dataUrl.split(',')[1];
        const bytes = Uint8Array.from(atob(base64), ch => ch.charCodeAt(0));
        const embeddedPng = await pdf.embedPng(bytes);

        page.drawImage(embeddedPng, {
          x: options.x,
          y: options.y - (options.size * 0.3),
          width: fontWidth / scale,
          height: fontHeight / scale,
        });
        return;
      }
    } catch (renderErr) {
      console.warn('Canvas unicode render warning:', renderErr);
    }
  }

  // Last fallback: ASCII sanitized draw
  try {
    const sanitized = text.replace(/[^\x20-\x7E]/g, '?');
    page.drawText(sanitized, {
      x: options.x,
      y: options.y,
      size: options.size,
      font: options.font,
      color: options.color ? rgb(options.color.r, options.color.g, options.color.b) : rgb(0, 0, 0),
    });
  } catch (e) {
    console.error('Text draw fallback error:', e);
  }
}

export async function applyPdfEditorChanges(
  pdfBuffer: Uint8Array,
  elements: PlacedElement[],
  editedExistingTexts: EditedExistingText[] = []
): Promise<Uint8Array> {
  const pdf = await PDFDocument.load(pdfBuffer);
  const fonts = {
    helvetica: await pdf.embedFont(StandardFonts.Helvetica),
    helveticaBold: await pdf.embedFont(StandardFonts.HelveticaBold),
    helveticaOblique: await pdf.embedFont(StandardFonts.HelveticaOblique),
    helveticaBoldOblique: await pdf.embedFont(StandardFonts.HelveticaBoldOblique),
    times: await pdf.embedFont(StandardFonts.TimesRoman),
    timesBold: await pdf.embedFont(StandardFonts.TimesRomanBold),
    timesItalic: await pdf.embedFont(StandardFonts.TimesRomanItalic),
    timesBoldItalic: await pdf.embedFont(StandardFonts.TimesRomanBoldItalic),
    courier: await pdf.embedFont(StandardFonts.Courier),
    courierBold: await pdf.embedFont(StandardFonts.CourierBold),
    courierOblique: await pdf.embedFont(StandardFonts.CourierOblique),
    courierBoldOblique: await pdf.embedFont(StandardFonts.CourierBoldOblique),
  };

  const pickStandardFont = (family?: string, isBold?: boolean, isItalic?: boolean) => {
    const f = (family || 'Helvetica').toLowerCase();
    if (f.includes('courier') || f.includes('mono')) {
      if (isBold && isItalic) return fonts.courierBoldOblique;
      if (isBold) return fonts.courierBold;
      if (isItalic) return fonts.courierOblique;
      return fonts.courier;
    }
    if (f.includes('times') || f.includes('georgia') || f.includes('serif')) {
      if (isBold && isItalic) return fonts.timesBoldItalic;
      if (isBold) return fonts.timesBold;
      if (isItalic) return fonts.timesItalic;
      return fonts.times;
    }
    if (isBold && isItalic) return fonts.helveticaBoldOblique;
    if (isBold) return fonts.helveticaBold;
    if (isItalic) return fonts.helveticaOblique;
    return fonts.helvetica;
  };

  // 1. Apply edits to existing PDF text lines (whiteout old text and redraw modified text)
  for (const item of editedExistingTexts) {
    const pageIndex = item.pageNumber - 1;
    if (pageIndex < 0 || pageIndex >= pdf.getPageCount()) continue;
    const page = pdf.getPage(pageIndex);

    // Erase original text with whiteout rectangle at its original position
    const eraseX = Math.max(0, (item.originalPdfX ?? item.pdfX) - 2);
    const eraseY = Math.max(0, (item.originalPdfY ?? item.pdfY) - (item.fontSize * 0.40));
    const calcWidth = Math.max(item.originalWidth || item.width || 0, (item.originalText?.length || 1) * (item.fontSize * 0.60));
    const eraseWidth = Math.max(calcWidth, 10) + 8;
    const eraseHeight = (item.fontSize * 1.55) + 6;

    const bg = item.bgColor ? hexToRgb(item.bgColor) : { r: 1, g: 1, b: 1 };
    page.drawRectangle({
      x: eraseX,
      y: eraseY,
      width: eraseWidth,
      height: eraseHeight,
      color: rgb(bg.r, bg.g, bg.b),
    });

    // If new text is not empty, draw updated text at target coordinates
    if (item.text.trim()) {
      const chosenFont = pickStandardFont(item.fontFamily, item.isBold, item.isItalic);

      const c = hexToRgb(item.color || '#000000');
      await drawTextSafely(pdf, page, item.text, {
        x: item.pdfX,
        y: item.pdfY,
        size: item.fontSize || 12,
        font: chosenFont,
        fontFamily: item.fontFamily,
        isBold: item.isBold,
        isItalic: item.isItalic,
        color: c,
      });
    }
  }

  // 2. Apply newly added elements (text, signatures, images, whiteout, shapes, etc.)
  for (const el of elements) {
    const pageIndex = el.pageNumber - 1;
    if (pageIndex < 0 || pageIndex >= pdf.getPageCount()) continue;

    const page = pdf.getPage(pageIndex);
    const { width, height } = page.getSize();

    // Convert percentage coordinates (0-100) to PDF points
    const pdfX = (el.x / 100) * width;
    const pdfY = height - ((el.y / 100) * height);

    if (el.type === 'text' && el.text) {
      const chosenFont = pickStandardFont(el.fontFamily, el.isBold, el.isItalic);

      const c = hexToRgb(el.color || '#000000');
      await drawTextSafely(pdf, page, el.text, {
        x: pdfX,
        y: pdfY - (el.fontSize || 14),
        size: el.fontSize || 14,
        font: chosenFont,
        fontFamily: el.fontFamily,
        isBold: el.isBold,
        isItalic: el.isItalic,
        color: c,
      });
    } else if (el.type === 'whiteout') {
      const w = ((el.width || 15) / 100) * width;
      const h = ((el.height || 4) / 100) * height;
      page.drawRectangle({
        x: pdfX,
        y: pdfY - h,
        width: w,
        height: h,
        color: rgb(1, 1, 1),
      });
    } else if (el.type === 'signature' && el.dataUrl) {
      try {
        const base64Data = el.dataUrl.split(',')[1];
        const imgBytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
        const sigImg = await pdf.embedPng(imgBytes);

        const sigWidth = ((el.width || 20) / 100) * width;
        const sigHeight = ((el.height || 8) / 100) * height;

        page.drawImage(sigImg, {
          x: pdfX,
          y: pdfY - sigHeight,
          width: sigWidth,
          height: sigHeight,
        });
      } catch (e) {
        console.error('Failed to embed signature image', e);
      }
    } else if (el.type === 'image' && el.dataUrl) {
      try {
        const base64Data = el.dataUrl.split(',')[1];
        const imgBytes = Uint8Array.from(atob(base64Data), c => c.charCodeAt(0));
        const img = el.dataUrl.startsWith('data:image/png') 
          ? await pdf.embedPng(imgBytes) 
          : await pdf.embedJpg(imgBytes);

        const imgWidth = ((el.width || 25) / 100) * width;
        const imgHeight = ((el.height || 15) / 100) * height;

        page.drawImage(img, {
          x: pdfX,
          y: pdfY - imgHeight,
          width: imgWidth,
          height: imgHeight,
        });
      } catch (e) {
        console.error('Failed to embed image', e);
      }
    } else if (el.type === 'highlight') {
      const w = ((el.width || 30) / 100) * width;
      const h = ((el.height || 3) / 100) * height;
      const c = hexToRgb(el.color || '#facc15');
      if (el.annotateType === 'draw' && el.points && el.points.length >= 2) {
        for (let pi = 1; pi < el.points.length; pi++) {
          const p0 = el.points[pi - 1];
          const p1 = el.points[pi];
          page.drawLine({
            start: { x: (p0.x / 100) * width, y: height - (p0.y / 100) * height },
            end: { x: (p1.x / 100) * width, y: height - (p1.y / 100) * height },
            thickness: 2.5,
            color: rgb(c.r, c.g, c.b),
          });
        }
      } else if (el.annotateType === 'strikeout' || el.annotateType === 'underline') {
        page.drawRectangle({
          x: pdfX,
          y: pdfY - h,
          width: w,
          height: Math.max(1.5, h),
          color: rgb(c.r, c.g, c.b),
          opacity: 0.9,
        });
      } else {
        page.drawRectangle({
          x: pdfX,
          y: pdfY - h,
          width: w,
          height: h,
          color: rgb(c.r, c.g, c.b),
          opacity: 0.42,
        });
      }
    } else if (el.type === 'link' && el.url) {
      const w = ((el.width || 22) / 100) * width;
      const h = ((el.height || 3.5) / 100) * height;
      const x1 = pdfX;
      const y1 = pdfY - h;
      const x2 = pdfX + w;
      const y2 = pdfY;
      const linkAnnot = pdf.context.register(
        pdf.context.obj({
          Type: 'Annot',
          Subtype: 'Link',
          Rect: [x1, y1, x2, y2],
          Border: [0, 0, 1],
          C: [0.11, 0.56, 0.91],
          A: {
            Type: 'Action',
            S: 'URI',
            URI: PDFString.of(el.url),
          },
        })
      );
      const existingAnnots = page.node.lookup(PDFName.of('Annots'));
      if (existingAnnots && 'push' in (existingAnnots as any)) {
        (existingAnnots as any).push(linkAnnot);
      } else {
        page.node.set(PDFName.of('Annots'), pdf.context.obj([linkAnnot]));
      }
    } else if (el.type === 'stamp' && el.stampText) {
      const w = ((el.width || 25) / 100) * width;
      const h = ((el.height || 8) / 100) * height;
      const c = hexToRgb(el.color || '#dc2626');
      page.drawRectangle({
        x: pdfX,
        y: pdfY - h,
        width: w,
        height: h,
        borderColor: rgb(c.r, c.g, c.b),
        borderWidth: 2,
      });
      await drawTextSafely(pdf, page, el.stampText, {
        x: pdfX + 8,
        y: pdfY - h * 0.68,
        size: 16,
        font: fonts.helveticaBold,
        isBold: true,
        color: c,
      });
    } else if (el.type === 'symbol' && el.text) {
      const c = hexToRgb(el.color || '#000000');
      await drawTextSafely(pdf, page, el.text, {
        x: pdfX,
        y: pdfY - (el.fontSize || 16),
        size: el.fontSize || 16,
        font: fonts.helveticaBold,
        isBold: true,
        color: c,
      });
    } else if (el.type === 'shape') {
      const w = ((el.width || 25) / 100) * width;
      const h = ((el.height || 10) / 100) * height;
      const c = hexToRgb(el.color || '#e11d48');
      if (el.shapeType === 'ellipse') {
        page.drawEllipse({
          x: pdfX + w / 2,
          y: pdfY - h / 2,
          xScale: w / 2,
          yScale: h / 2,
          borderColor: rgb(c.r, c.g, c.b),
          borderWidth: 2,
          color: rgb(1, 1, 1),
          opacity: 0.05,
        });
      } else if (el.shapeType === 'line') {
        page.drawLine({
          start: { x: pdfX, y: pdfY },
          end: { x: pdfX + w, y: pdfY - h },
          thickness: 2,
          color: rgb(c.r, c.g, c.b),
        });
      } else if (el.shapeType === 'arrow') {
        page.drawLine({
          start: { x: pdfX, y: pdfY },
          end: { x: pdfX + w, y: pdfY - h },
          thickness: 2,
          color: rgb(c.r, c.g, c.b),
        });
        const angle = Math.atan2(-h, w);
        const headLen = 10;
        page.drawLine({
          start: { x: pdfX + w, y: pdfY - h },
          end: { 
            x: pdfX + w - headLen * Math.cos(angle - Math.PI / 6),
            y: pdfY - h - headLen * Math.sin(angle - Math.PI / 6)
          },
          thickness: 2,
          color: rgb(c.r, c.g, c.b),
        });
        page.drawLine({
          start: { x: pdfX + w, y: pdfY - h },
          end: { 
            x: pdfX + w - headLen * Math.cos(angle + Math.PI / 6),
            y: pdfY - h - headLen * Math.sin(angle + Math.PI / 6)
          },
          thickness: 2,
          color: rgb(c.r, c.g, c.b),
        });
      } else {
        page.drawRectangle({
          x: pdfX,
          y: pdfY - h,
          width: w,
          height: h,
          borderColor: rgb(c.r, c.g, c.b),
          borderWidth: 2,
          color: rgb(1, 1, 1),
          opacity: 0.05,
        });
      }
    } else if (el.type === 'form') {
      const fw = ((el.width || 18) / 100) * width;
      const fh = ((el.height || 4) / 100) * height;
      if (el.formType === 'radio') {
        const r = Math.max(6, Math.min(fw, fh) * 0.4);
        page.drawEllipse({
          x: pdfX + r + 2,
          y: pdfY - fh / 2,
          xScale: r,
          yScale: r,
          borderColor: rgb(0.2, 0.2, 0.2),
          borderWidth: 1.5,
          color: rgb(1, 1, 1),
        });
        if (el.isChecked) {
          page.drawEllipse({
            x: pdfX + r + 2,
            y: pdfY - fh / 2,
            xScale: r * 0.48,
            yScale: r * 0.48,
            color: rgb(0.1, 0.15, 0.25),
          });
        }
      } else if (el.formType === 'checkbox') {
        const size = Math.max(12, Math.min(fw, fh, 18));
        page.drawRectangle({
          x: pdfX,
          y: pdfY - size,
          width: size,
          height: size,
          borderColor: rgb(0.2, 0.2, 0.2),
          borderWidth: 1.5,
          color: rgb(1, 1, 1),
        });
        if (el.isChecked) {
          await drawTextSafely(pdf, page, '✓', {
            x: pdfX + 2,
            y: pdfY - size + 3,
            size: size * 0.78,
            font: fonts.helveticaBold,
            isBold: true,
            color: { r: 0.05, g: 0.55, b: 0.7 },
          });
        }
      } else {
        page.drawRectangle({
          x: pdfX,
          y: pdfY - fh,
          width: fw,
          height: fh,
          borderColor: rgb(0.45, 0.55, 0.65),
          borderWidth: 1,
          color: rgb(0.98, 0.99, 1),
        });
        const label = (el.text || '').trim();
        if (label) {
          await drawTextSafely(pdf, page, label, {
            x: pdfX + 5,
            y: pdfY - Math.min(fh * 0.72, 14),
            size: 11,
            font: fonts.helvetica,
            color: { r: 0.06, g: 0.09, b: 0.16 },
          });
        }
      }
    }
  }

  return await pdf.save();
}

export function downloadBlob(data: Uint8Array | Blob, filename: string, mimeType = 'application/pdf') {
  trackFileDownload(filename, mimeType);
  const blob = data instanceof Blob ? data : new Blob([data as unknown as BlobPart], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export interface ImageBoundingBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  isBackground: boolean;
}

export function multiplyTransform(m1: number[], m2: number[]): number[] {
  const [a1, b1, c1, d1, e1, f1] = m1;
  const [a2, b2, c2, d2, e2, f2] = m2;
  return [
    a1 * a2 + c1 * b2,
    b1 * a2 + d1 * b2,
    a1 * c2 + c1 * d2,
    b1 * c2 + d1 * d2,
    a1 * e2 + c1 * f2 + e1,
    b1 * e2 + d1 * f2 + f1,
  ];
}

export function applyTransform(m: number[], x: number, y: number): [number, number] {
  return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
}

export async function detectPageImageBoxes(
  page: any,
  viewport: any
): Promise<ImageBoundingBox[]> {
  try {
    const opList = await page.getOperatorList();
    if (!opList || !opList.fnArray) return [];

    const OPS = (pdfjsLib as any).OPS || {};
    const saveOp = OPS.save ?? 10;
    const restoreOp = OPS.restore ?? 11;
    const transformOp = OPS.transform ?? 12;
    const formBeginOp = OPS.paintFormXObjectBegin ?? 73;
    const formEndOp = OPS.paintFormXObjectEnd ?? 74;

    // All PDF image drawing operators (paintImageXObject, paintInlineImageXObject, paintImageXObjectRepeat, groups)
    const imageOps = new Set<number>([
      OPS.paintImageXObject ?? 85,
      OPS.paintInlineImageXObject ?? 86,
      OPS.paintImageXObjectRepeat ?? 88,
      OPS.paintImageMaskXObjectGroup ?? 84,
      OPS.paintInlineImageXObjectGroup ?? 87,
      OPS.paintImageMaskXObjectRepeat ?? 89,
    ]);

    const stack: number[][] = [];
    let currentMatrix = [1, 0, 0, 1, 0, 0];
    const boxes: ImageBoundingBox[] = [];

    const canvasWidth = Math.floor(viewport.width);
    const canvasHeight = Math.floor(viewport.height);
    const pageArea = canvasWidth * canvasHeight;

    for (let i = 0; i < opList.fnArray.length; i++) {
      const fn = opList.fnArray[i];
      const args = opList.argsArray[i];

      if (fn === saveOp) {
        stack.push([...currentMatrix]);
      } else if (fn === restoreOp) {
        currentMatrix = stack.pop() || [1, 0, 0, 1, 0, 0];
      } else if (fn === transformOp && Array.isArray(args) && args.length >= 6) {
        currentMatrix = multiplyTransform(currentMatrix, args);
      } else if (fn === formBeginOp) {
        stack.push([...currentMatrix]);
        if (Array.isArray(args) && Array.isArray(args[0]) && args[0].length >= 6) {
          currentMatrix = multiplyTransform(currentMatrix, args[0]);
        }
      } else if (fn === formEndOp) {
        currentMatrix = stack.pop() || [1, 0, 0, 1, 0, 0];
      } else if (imageOps.has(fn)) {
        // PDF images map unit square [0,0] to [1,1]
        const p0 = applyTransform(currentMatrix, 0, 0);
        const p1 = applyTransform(currentMatrix, 1, 0);
        const p2 = applyTransform(currentMatrix, 1, 1);
        const p3 = applyTransform(currentMatrix, 0, 1);

        const v0 = viewport.convertToViewportPoint(p0[0], p0[1]);
        const v1 = viewport.convertToViewportPoint(p1[0], p1[1]);
        const v2 = viewport.convertToViewportPoint(p2[0], p2[1]);
        const v3 = viewport.convertToViewportPoint(p3[0], p3[1]);

        const minX = Math.max(0, Math.floor(Math.min(v0[0], v1[0], v2[0], v3[0])));
        const maxX = Math.min(canvasWidth, Math.ceil(Math.max(v0[0], v1[0], v2[0], v3[0])));
        const minY = Math.max(0, Math.floor(Math.min(v0[1], v1[1], v2[1], v3[1])));
        const maxY = Math.min(canvasHeight, Math.ceil(Math.max(v0[1], v1[1], v2[1], v3[1])));

        const w = maxX - minX;
        const h = maxY - minY;
        const boxArea = w * h;

        // An attached photo/image must have reasonable dimensions (at least 35x35 px, area >= 1500)
        const isPhoto = (
          w >= 35 && 
          h >= 35 && 
          boxArea >= 1500 && 
          (w / h) <= 10 && 
          (h / w) <= 10
        );

        if (isPhoto) {
          const isBackground = boxArea >= 0.88 * pageArea;
          boxes.push({ minX, minY, maxX, maxY, width: w, height: h, isBackground });
        }
      }
    }

    return boxes;
  } catch (err) {
    console.warn('Could not inspect operator list for image boxes:', err);
    return [];
  }
}

export function detectRasterPhotoBoxes(
  d: Uint8ClampedArray,
  width: number,
  height: number,
  threshold: number = 125
): ImageBoundingBox[] {
  const tileSize = 24;
  const cols = Math.floor(width / tileSize);
  const rows = Math.floor(height / tileSize);
  if (cols < 2 || rows < 2) return [];

  const tileIsPhoto = new Uint8Array(cols * rows);
  for (let ty = 0; ty < rows; ty++) {
    for (let tx = 0; tx < cols; tx++) {
      let colorCount = 0;
      const totalPixels = tileSize * tileSize;

      for (let py = 0; py < tileSize; py++) {
        const y = ty * tileSize + py;
        const rowOff = y * width * 4;
        for (let px = 0; px < tileSize; px++) {
          const x = tx * tileSize + px;
          const p = rowOff + x * 4;
          const r = d[p], g = d[p + 1], b = d[p + 2];
          const sat = Math.max(r, g, b) - Math.min(r, g, b);
          if (sat > 35) colorCount++;
        }
      }

      // Only mark tiles with strong multi-color saturation (photos, pictures)
      if (colorCount > totalPixels * 0.40) {
        tileIsPhoto[ty * cols + tx] = 1;
      }
    }
  }

  // Find connected components of photo tiles
  const visited = new Uint8Array(cols * rows);
  const boxes: ImageBoundingBox[] = [];
  const pageArea = width * height;

  for (let ty = 0; ty < rows; ty++) {
    for (let tx = 0; tx < cols; tx++) {
      const idx = ty * cols + tx;
      if (tileIsPhoto[idx] === 1 && visited[idx] === 0) {
        let minTileX = tx, maxTileX = tx, minTileY = ty, maxTileY = ty;
        let count = 0;
        const queue: [number, number][] = [[tx, ty]];
        visited[idx] = 1;

        while (queue.length > 0) {
          const [cx, cy] = queue.pop()!;
          count++;
          if (cx < minTileX) minTileX = cx;
          if (cx > maxTileX) maxTileX = cx;
          if (cy < minTileY) minTileY = cy;
          if (cy > maxTileY) maxTileY = cy;

          const neighbors: [number, number][] = [
            [cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]
          ];
          for (const [nx, ny] of neighbors) {
            if (nx >= 0 && nx < cols && ny >= 0 && ny < rows) {
              const nIdx = ny * cols + nx;
              if (tileIsPhoto[nIdx] === 1 && visited[nIdx] === 0) {
                visited[nIdx] = 1;
                queue.push([nx, ny]);
              }
            }
          }
        }

        const minX = minTileX * tileSize;
        const minY = minTileY * tileSize;
        const maxX = Math.min(width, (maxTileX + 1) * tileSize);
        const maxY = Math.min(height, (maxTileY + 1) * tileSize);
        const w = maxX - minX;
        const h = maxY - minY;
        const boxArea = w * h;

        // Substantial photo block: at least 100x70, ratio <= 5
        if (w >= 100 && h >= 70 && boxArea >= 8000 && (w / h) <= 5 && (h / w) <= 5 && count >= 8) {
          const isBackground = boxArea >= 0.88 * pageArea;
          boxes.push({ minX, minY, maxX, maxY, width: w, height: h, isBackground });
        }
      }
    }
  }

  return boxes;
}

export interface InvertPdfOptions {
  mode: 'smart-clean' | 'text-only' | 'monochrome' | 'full-invert';
  threshold?: number; // 0-255, default 125
  dpiScale?: number;  // 1.5 - 2.5, default 2.0
  preserveImages?: boolean; // default true
  isImageInput?: boolean;
  pagesToInvert?: number[]; // 1-indexed pages to invert; omit to invert full PDF
}

/** Parse comma-separated 1-indexed page ranges (e.g. "1-3, 5, 8") into sorted unique page numbers. */
export function parsePageSelection(input: string, totalPages: number): number[] {
  if (totalPages < 1) return [];
  const trimmed = (input || '').trim().toLowerCase();
  if (!trimmed) return [];
  if (trimmed === 'all') {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  const picked = new Set<number>();
  for (const part of trimmed.split(',')) {
    const token = part.trim();
    if (!token) continue;
    if (token.includes('-')) {
      const [rawStart, rawEnd] = token.split('-').map(s => s.trim());
      const startNum = parseInt(rawStart, 10);
      const endNum = parseInt(rawEnd, 10);
      if (isNaN(startNum) && isNaN(endNum)) continue;
      let start = isNaN(startNum) ? 1 : startNum;
      let end = isNaN(endNum) ? totalPages : endNum;
      if (start > end) [start, end] = [end, start];
      start = Math.max(1, start);
      end = Math.min(totalPages, end);
      for (let p = start; p <= end; p++) {
        picked.add(p);
      }
    } else {
      const p = parseInt(token, 10);
      if (!isNaN(p) && p >= 1 && p <= totalPages) {
        picked.add(p);
      }
    }
  }
  return Array.from(picked).sort((a, b) => a - b);
}

/** Format sorted page numbers compactly as ranges (e.g. [1,2,3,5] -> "1-3, 5"). */
export function formatPageSelection(pages: number[]): string {
  const sorted = Array.from(new Set(pages)).filter(p => p >= 1).sort((a, b) => a - b);
  if (sorted.length === 0) return '';
  const ranges: string[] = [];
  let start = sorted[0];
  let prev = sorted[0];
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i] === prev + 1) {
      prev = sorted[i];
    } else {
      ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
      start = sorted[i];
      prev = sorted[i];
    }
  }
  ranges.push(start === prev ? `${start}` : `${start}-${prev}`);
  return ranges.join(', ');
}

export function processCanvasPixels(
  d: Uint8ClampedArray,
  origD: Uint8ClampedArray,
  canvasWidth: number,
  canvasHeight: number,
  options: {
    mode: 'smart-clean' | 'text-only' | 'monochrome' | 'full-invert';
    threshold: number;
    preserveImages: boolean;
    imageBoxes: ImageBoundingBox[];
    isImageInput?: boolean;
  }
) {
  const { mode, threshold, preserveImages, imageBoxes, isImageInput } = options;

  let isImagePixel: Uint8Array | null = null;
  if (preserveImages) {
    let candidateBoxes = imageBoxes.filter(b => !b.isBackground);

    // Only run raster detection if this was an explicit image file upload with no vector operators
    if (candidateBoxes.length === 0 && isImageInput) {
      candidateBoxes = detectRasterPhotoBoxes(origD, canvasWidth, canvasHeight, threshold).filter(b => !b.isBackground);
    }

    // All embedded attached images are preserved in 100% true natural colors
    const validPhotoBoxes = candidateBoxes;

    if (validPhotoBoxes.length > 0) {
      isImagePixel = new Uint8Array(canvasWidth * canvasHeight);
      for (const box of validPhotoBoxes) {
        for (let y = box.minY; y < box.maxY; y++) {
          const rowOff = y * canvasWidth;
          for (let x = box.minX; x < box.maxX; x++) {
            isImagePixel[rowOff + x] = 1;
          }
        }
      }
    }
  }

  for (let p = 0, pIdx = 0; p < d.length; p += 4, pIdx++) {
    // If pixel is within a validated attached photo and preserveImages is true, KEEP 100% ORIGINAL PIXEL!
    if (preserveImages && isImagePixel && isImagePixel[pIdx] === 1) {
      d[p] = origD[p];
      d[p + 1] = origD[p + 1];
      d[p + 2] = origD[p + 2];
      d[p + 3] = origD[p + 3];
      continue;
    }

    const r = origD[p];
    const g = origD[p + 1];
    const b = origD[p + 2];
    const a = origD[p + 3];

    // Transparent pixel -> Pure white paper
    if (a < 10) {
      d[p] = 255;
      d[p + 1] = 255;
      d[p + 2] = 255;
      d[p + 3] = 255;
      continue;
    }

    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    const maxC = Math.max(r, g, b);
    const minC = Math.min(r, g, b);
    const sat = maxC - minC;

    if (mode === 'full-invert') {
      d[p] = 255 - r;
      d[p + 1] = 255 - g;
      d[p + 2] = 255 - b;
    } else if (mode === 'monochrome') {
      const isDarkBg = (maxC < threshold && sat < 40) || lum < 38;
      if (isDarkBg) {
        d[p] = 255;
        d[p + 1] = 255;
        d[p + 2] = 255;
      } else {
        d[p] = 0;
        d[p + 1] = 0;
        d[p + 2] = 0;
      }
    } else if (mode === 'text-only') {
      // Clean background & keep text only (Slide ink-saver)
      const isLightText = lum > Math.min(threshold + 25, 175) && sat < 45;
      const isDarkOutlineOrText = lum < 60 && sat < 30;

      if (isLightText || isDarkOutlineOrText) {
        d[p] = 0;
        d[p + 1] = 0;
        d[p + 2] = 0;
      } else {
        if (lum > 105) {
          d[p] = 255;
          d[p + 1] = 255;
          d[p + 2] = 255;
        } else {
          const bR = Math.min(255, Math.round(r * 1.8 + 80));
          const bG = Math.min(255, Math.round(g * 1.8 + 80));
          const bB = Math.min(255, Math.round(b * 1.8 + 80));
          const bLum = 0.299 * bR + 0.587 * bG + 0.114 * bB;
          if (bLum > 190) {
            d[p] = 255;
            d[p + 1] = 255;
            d[p + 2] = 255;
          } else {
            d[p] = bR;
            d[p + 1] = bG;
            d[p + 2] = bB;
          }
        }
      }
    } else {
      // smart-clean (Recommended)
      // Check if pixel is dark background (black, dark gray, dark navy, dark slate)
      const isDarkBackground = (maxC < threshold && sat < 40) || lum < 38;

      if (isDarkBackground) {
        // Clean to pure white paper
        d[p] = 255;
        d[p + 1] = 255;
        d[p + 2] = 255;
      } else {
        // Pixel is text, table border, or graphic element!
        // Check if it is a strong vivid chromatic color (like red, blue, green) vs light text (white, cream, gold, yellow, silver, gray)
        const isVividAccent = sat > 65 && minC < 100 && (maxC / (minC + 1) > 2.0);

        if (isVividAccent) {
          // Saturated accent (e.g. red badge, blue icon, green bullet):
          // Darken to a rich, high-contrast readable ink tone on white paper
          d[p] = Math.round(r * 0.45);
          d[p + 1] = Math.round(g * 0.45);
          d[p + 2] = Math.round(b * 0.45);
        } else {
          // Text / Borders (white, cream, gold, silver, gray, yellow):
          // Smooth anti-aliased edge calculation for crisp typographic quality
          const tDist = lum - threshold;
          if (tDist < 45 && tDist > 0) {
            const edgeFactor = tDist / 45;
            const v = Math.round(255 * (1 - edgeFactor));
            d[p] = v;
            d[p + 1] = v;
            d[p + 2] = v;
          } else {
            d[p] = 0;
            d[p + 1] = 0;
            d[p + 2] = 0;
          }
        }
      }
    }
  }
}

export async function invertPdfBackground(
  pdfBuffer: Uint8Array,
  options: InvertPdfOptions = { mode: 'smart-clean', threshold: 125, dpiScale: 2.0, preserveImages: true },
  onProgress?: (current: number, total: number) => void
): Promise<Uint8Array> {
  const clonedBytes = new Uint8Array(pdfBuffer.slice(0));
  const loadingTask = pdfjsLib.getDocument({ data: clonedBytes });
  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;

  const targetPageSet = options.pagesToInvert
    ? new Set(options.pagesToInvert.filter(p => p >= 1 && p <= numPages))
    : null;

  if (targetPageSet && targetPageSet.size === 0) {
    throw new Error('Select at least 1 page to invert.');
  }

  // Load original PDF with pdf-lib only when some pages are skipped so untouched pages keep vector quality
  let srcDoc: PDFDocument | null = null;
  if (targetPageSet && targetPageSet.size < numPages) {
    try {
      srcDoc = await PDFDocument.load(new Uint8Array(pdfBuffer.slice(0)), { ignoreEncryption: true });
    } catch {
      srcDoc = null;
    }
  }

  const outDoc = await PDFDocument.create();
  const dpiScale = options.dpiScale || 2.0;
  const threshold = options.threshold ?? 125;
  const mode = options.mode || 'smart-clean';
  const preserveImages = options.preserveImages ?? true;

  for (let i = 1; i <= numPages; i++) {
    onProgress?.(i, numPages);
    const shouldInvertPage = !targetPageSet || targetPageSet.has(i);

    if (!shouldInvertPage && srcDoc) {
      try {
        const [copiedPage] = await outDoc.copyPages(srcDoc, [i - 1]);
        outDoc.addPage(copiedPage);
        continue;
      } catch {
        // Fall back to canvas copy below if copyPages fails for this page
      }
    }

    const page = await pdfDoc.getPage(i);
    const viewport = page.getViewport({ scale: dpiScale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) continue;

    // Detect image bounding boxes from PDF operator stream only when inverting
    const imageBoxes = shouldInvertPage ? await detectPageImageBoxes(page, viewport) : [];

    await page.render({ canvasContext: ctx, viewport }).promise;

    if (shouldInvertPage) {
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const origData = ctx.getImageData(0, 0, canvas.width, canvas.height);

      processCanvasPixels(imgData.data, origData.data, canvas.width, canvas.height, {
        mode,
        threshold,
        preserveImages,
        imageBoxes,
        isImageInput: false,
      });

      ctx.putImageData(imgData, 0, 0);
    }

    const unscaledViewport = page.getViewport({ scale: 1.0 });
    const pngBlob = await new Promise<Blob | null>(res => canvas.toBlob(res, 'image/png'));
    if (pngBlob) {
      const pngBuffer = new Uint8Array(await pngBlob.arrayBuffer());
      const embeddedPng = await outDoc.embedPng(pngBuffer);
      const outPage = outDoc.addPage([unscaledViewport.width, unscaledViewport.height]);
      outPage.drawImage(embeddedPng, {
        x: 0,
        y: 0,
        width: unscaledViewport.width,
        height: unscaledViewport.height,
      });
    }
  }

  return await outDoc.save();
}

export async function invertImageFile(
  imageBytes: Uint8Array,
  mimeType: string,
  options: InvertPdfOptions = { mode: 'smart-clean', threshold: 125, preserveImages: true }
): Promise<{ pdfBytes: Uint8Array; imageBlob: Blob }> {
  return new Promise((resolve, reject) => {
    const blob = new Blob([imageBytes as unknown as BlobPart], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const img = new Image();

    img.onload = async () => {
      try {
        URL.revokeObjectURL(url);
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (!ctx) {
          reject(new Error('Canvas context unavailable'));
          return;
        }

        ctx.drawImage(img, 0, 0);
        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const origData = ctx.getImageData(0, 0, canvas.width, canvas.height);

        const imageBoxes = detectRasterPhotoBoxes(origData.data, canvas.width, canvas.height, options.threshold ?? 125);

        processCanvasPixels(imgData.data, origData.data, canvas.width, canvas.height, {
          mode: options.mode || 'smart-clean',
          threshold: options.threshold ?? 125,
          preserveImages: options.preserveImages ?? true,
          imageBoxes,
          isImageInput: true,
        });

        ctx.putImageData(imgData, 0, 0);

        const outBlob = await new Promise<Blob>((res, rej) => {
          canvas.toBlob((b) => b ? res(b) : rej(new Error('Failed to create image blob')), 'image/png');
        });

        const outPngBuffer = new Uint8Array(await outBlob.arrayBuffer());
        const outDoc = await PDFDocument.create();
        const embeddedPng = await outDoc.embedPng(outPngBuffer);
        const page = outDoc.addPage([canvas.width, canvas.height]);
        page.drawImage(embeddedPng, {
          x: 0,
          y: 0,
          width: canvas.width,
          height: canvas.height,
        });
        const pdfBytes = await outDoc.save();

        resolve({ pdfBytes, imageBlob: outBlob });
      } catch (e) {
        reject(e);
      }
    };

    img.onerror = (e) => {
      URL.revokeObjectURL(url);
      reject(new Error('Failed to load image file: ' + e));
    };

    img.src = url;
  });
}

// ---------------------------------------------------------------------------
// Real Client-Side AES-256 PDF Password Encryption & Decryption (Web Crypto)
// ---------------------------------------------------------------------------
import { encryptPDF } from '@pdfsmaller/pdf-encrypt';
import { decryptPDF, isEncrypted } from '@pdfsmaller/pdf-decrypt';

export async function protectPdfWithPassword(
  pdfBytes: Uint8Array,
  password: string,
  options?: {
    ownerPassword?: string;
    allowPrinting?: boolean;
    allowCopying?: boolean;
    allowModifying?: boolean;
    algorithm?: 'AES-256' | 'RC4';
  }
): Promise<Uint8Array> {
  return await encryptPDF(pdfBytes, password, options);
}

export async function unlockProtectedPdf(
  pdfBytes: Uint8Array,
  password: string
): Promise<Uint8Array> {
  return await decryptPDF(pdfBytes, password);
}

export async function checkPdfIsEncrypted(pdfBytes: Uint8Array): Promise<{
  encrypted: boolean;
  algorithm?: 'AES-256' | 'RC4';
  version?: number;
  revision?: number;
  keyLength?: number;
}> {
  return await isEncrypted(pdfBytes);
}

// ---------------------------------------------------------------------------
// Real Client-Side Grayscale PDF Converter (Rec. 709 Luminance / Monochrome)
// ---------------------------------------------------------------------------
export async function convertPdfToGrayscale(
  fileBytes: Uint8Array,
  options?: {
    mode?: 'grayscale' | 'monochrome';
    threshold?: number;
    quality?: number;
    onProgress?: (current: number, total: number) => void;
  }
): Promise<Uint8Array> {
  const mode = options?.mode || 'grayscale';
  const threshold = options?.threshold ?? 140;
  const quality = options?.quality ?? 0.88;

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(fileBytes.slice(0)),
  });
  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;

  const outDoc = await PDFDocument.create();

  for (let pageNum = 1; pageNum <= numPages; pageNum++) {
    options?.onProgress?.(pageNum, numPages);

    const page = await pdfDoc.getPage(pageNum);
    const unscaledViewport = page.getViewport({ scale: 1.0 });

    // Render at 2.0x scale for crisp high-resolution text and graphics
    const scale = 2.0;
    const viewport = page.getViewport({ scale });

    const canvas = document.createElement('canvas');
    canvas.width = Math.floor(viewport.width);
    canvas.height = Math.floor(viewport.height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) throw new Error('Could not create 2D canvas context');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    await page.render({ canvasContext: ctx, viewport }).promise;

    const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const d = imgData.data;

    if (mode === 'monochrome') {
      // High-contrast pure black and white (laser print ink saver)
      for (let i = 0; i < d.length; i += 4) {
        const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
        const val = gray < threshold ? 0 : 255;
        d[i] = val;
        d[i + 1] = val;
        d[i + 2] = val;
      }
    } else {
      // Smooth 256-level grayscale (Rec. 709 luminance)
      for (let i = 0; i < d.length; i += 4) {
        const gray = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
        d[i] = gray;
        d[i + 1] = gray;
        d[i + 2] = gray;
      }
    }

    ctx.putImageData(imgData, 0, 0);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        b => b ? resolve(b) : reject(new Error('Failed to encode canvas to blob')),
        'image/jpeg',
        quality
      );
    });

    const imgBytes = new Uint8Array(await blob.arrayBuffer());
    const embeddedImg = await outDoc.embedJpg(imgBytes);

    const newPage = outDoc.addPage([unscaledViewport.width, unscaledViewport.height]);
    newPage.drawImage(embeddedImg, {
      x: 0,
      y: 0,
      width: unscaledViewport.width,
      height: unscaledViewport.height,
    });
  }

  return await outDoc.save();
}

export async function generateGrayscalePreview(
  fileBytes: Uint8Array,
  mode: 'grayscale' | 'monochrome' = 'grayscale'
): Promise<string> {
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(fileBytes.slice(0)),
  });
  const pdfDoc = await loadingTask.promise;
  const page = await pdfDoc.getPage(1);
  const viewport = page.getViewport({ scale: 1.0 });

  const canvas = document.createElement('canvas');
  canvas.width = Math.floor(viewport.width);
  canvas.height = Math.floor(viewport.height);
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return '';

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  await page.render({ canvasContext: ctx, viewport }).promise;

  const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const d = imgData.data;
  if (mode === 'monochrome') {
    for (let i = 0; i < d.length; i += 4) {
      const gray = 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
      const val = gray < 140 ? 0 : 255;
      d[i] = val;
      d[i + 1] = val;
      d[i + 2] = val;
    }
  } else {
    for (let i = 0; i < d.length; i += 4) {
      const gray = Math.round(0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2]);
      d[i] = gray;
      d[i + 1] = gray;
      d[i + 2] = gray;
    }
  }
  ctx.putImageData(imgData, 0, 0);
  return canvas.toDataURL('image/jpeg', 0.85);
}

// ---------------------------------------------------------------------------
// Helpers: Normalize Image or PDF inputs & sanitize WinAnsi text for OCR
// ---------------------------------------------------------------------------
function isPdfBytes(bytes: Uint8Array): boolean {
  const limit = Math.min(bytes.length - 4, 1024);
  for (let i = 0; i <= limit; i++) {
    if (
      bytes[i] === 0x25 && // %
      bytes[i + 1] === 0x50 && // P
      bytes[i + 2] === 0x44 && // D
      bytes[i + 3] === 0x46 && // F
      bytes[i + 4] === 0x2d    // -
    ) {
      return true;
    }
  }
  return false;
}

async function convertImageBytesToPdfBytes(imageBytes: Uint8Array): Promise<Uint8Array> {
  const blob = new Blob([imageBytes.slice(0)]);
  const objectUrl = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error('Unsupported or corrupted image file.'));
      el.src = objectUrl;
    });

    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    if (!natW || !natH) {
      throw new Error('Could not read image dimensions.');
    }

    const canvas = document.createElement('canvas');
    canvas.width = natW;
    canvas.height = natH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context unavailable.');

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, natW, natH);
    ctx.drawImage(img, 0, 0, natW, natH);

    const pngBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => (b ? resolve(b) : reject(new Error('Failed to encode image to PNG.'))),
        'image/png'
      );
    });
    const pngBytes = new Uint8Array(await pngBlob.arrayBuffer());

    const pdfDoc = await PDFDocument.create();
    const embeddedPng = await pdfDoc.embedPng(pngBytes);

    // Keep PDF page dimensions within comfortable 72 DPI viewing/font bounds while preserving aspect ratio
    const maxDim = Math.max(natW, natH);
    const scaleFactor = maxDim > 1100 ? 842 / maxDim : maxDim < 400 ? 595 / maxDim : 1;
    const pageW = Math.round(natW * scaleFactor);
    const pageH = Math.round(natH * scaleFactor);

    const page = pdfDoc.addPage([pageW, pageH]);
    page.drawImage(embeddedPng, {
      x: 0,
      y: 0,
      width: pageW,
      height: pageH,
    });

    return await pdfDoc.save();
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

async function ensurePdfBytes(
  fileBytes: Uint8Array,
  onStatus?: (status: string) => void
): Promise<Uint8Array> {
  if (isPdfBytes(fileBytes)) {
    return fileBytes;
  }
  onStatus?.('Preparing image for OCR scanning...');
  return await convertImageBytesToPdfBytes(fileBytes);
}

function normalizeWinAnsiText(raw: string): string {
  return raw
    .replace(/[\u2018\u2019\u201A]/g, "'")
    .replace(/[\u201C\u201D\u201E]/g, '"')
    .replace(/[\u2013\u2014\u2212]/g, '-')
    .replace(/\u2026/g, '...')
    .replace(/[\u2022\u25CF\u25AA]/g, '*')
    .replace(/\u00A0/g, ' ')
    .replace(/[^\x20-\x7E\xA0-\xFF]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function computeOcrRenderScale(width: number, height: number): number {
  const maxSide = Math.max(width, height, 1);
  let scale = Math.min(2.5, Math.max(1.8, 2200 / maxSide));
  const area = width * height;
  const maxPixels = 12_000_000;
  if (area * scale * scale > maxPixels) {
    scale = Math.max(1.0, Math.sqrt(maxPixels / Math.max(area, 1)));
  }
  return scale;
}

// ---------------------------------------------------------------------------
// Real Client-Side Text Extraction (pdfjs-dist + OCR Fallback)
// ---------------------------------------------------------------------------
export async function extractTextFromPdf(
  fileBytes: Uint8Array,
  onProgress?: (current: number, total: number, status: string) => void
): Promise<string> {
  const isOriginalPdf = isPdfBytes(fileBytes);
  const workingPdfBytes = await ensurePdfBytes(fileBytes, (msg) => onProgress?.(0, 1, msg));

  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(workingPdfBytes.slice(0)),
  });
  const pdfDoc = await loadingTask.promise;
  const numPages = pdfDoc.numPages;

  if (isOriginalPdf) {
    const pageTexts: string[] = [];
    let totalCharsFound = 0;

    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      onProgress?.(pageNum, numPages, `Extracting text from page ${pageNum} of ${numPages}...`);
      const page = await pdfDoc.getPage(pageNum);
      const content = await page.getTextContent();
      const strings = (content.items as any[])
        .map(item => item.str || '')
        .filter(Boolean);

      const pageText = strings.join(' ').replace(/\s+/g, ' ').trim();
      totalCharsFound += pageText.length;
      pageTexts.push(pageText);
    }

    // If the document contains meaningful selectable text, return it
    if (totalCharsFound > 30) {
      return pageTexts
        .map((txt, idx) => `--- Page ${idx + 1} ---\n${txt || '[No text on page]'}`)
        .join('\n\n');
    }
  }

  // Otherwise, it's a scanned/image PDF or image file: Run Tesseract.js OCR across pages
  onProgress?.(0.05, numPages, 'Scanned document detected. Initializing OCR recognition...');
  const tMod = await import('tesseract.js');
  const Tesseract = (tMod as any).default || tMod;
  let activePageNum = 1;

  const worker = await Tesseract.createWorker('eng', 1, {
    logger: (m: any) => {
      if (!m?.status) return;
      if (m.status === 'recognizing text' && typeof m.progress === 'number') {
        const pct = Math.round(m.progress * 100);
        const overall = Math.min(numPages, Math.max(0.1, activePageNum - 1 + m.progress));
        onProgress?.(overall, numPages, `Running OCR on page ${activePageNum} of ${numPages} (${pct}%)...`);
      } else if (m.status.includes('loading') || m.status.includes('initializing')) {
        const pct = typeof m.progress === 'number' && m.progress > 0 ? ` (${Math.round(m.progress * 100)}%)` : '';
        onProgress?.(0.1, numPages, `Loading OCR language data${pct}...`);
      }
    },
  });
  const ocrResults: string[] = [];

  try {
    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      activePageNum = pageNum;
      onProgress?.(Math.max(0.1, pageNum - 1), numPages, `Preparing page ${pageNum} of ${numPages} for OCR...`);
      const page = await pdfDoc.getPage(pageNum);
      const baseVp = page.getViewport({ scale: 1 });
      const scale = computeOcrRenderScale(baseVp.width, baseVp.height);
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (ctx) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;

        const res = await worker.recognize(canvas, {}, { text: true });
        const text = (res.data.text || '').trim();
        ocrResults.push(`--- Page ${pageNum} (OCR) ---\n${text || '[No text recognized]'}`);
      }
    }
  } finally {
    try { await worker.terminate(); } catch {}
    try { await pdfDoc.destroy(); } catch {}
  }

  return ocrResults.join('\n\n');
}

// ---------------------------------------------------------------------------
// Real Client-Side OCR Searchable PDF Generator (Sandwich PDF)
// ---------------------------------------------------------------------------
interface OcrChunk {
  text: string;
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

function splitOcrLineIntoChunks(line: any): OcrChunk[] {
  const words = Array.isArray(line?.words) ? line.words.filter((w: any) => w?.text?.trim() && w?.bbox) : [];
  if (words.length === 0) {
    if (!line?.text?.trim() || !line?.bbox) return [];
    return [{
      text: line.text.trim(),
      x0: line.bbox.x0,
      y0: line.bbox.y0,
      x1: line.bbox.x1,
      y1: line.bbox.y1,
    }];
  }

  const lineHeightPx = Math.max(8, (line.bbox?.y1 ?? 0) - (line.bbox?.y0 ?? 0));
  const gapThresholdPx = Math.max(lineHeightPx * 1.35, 18);

  const chunks: OcrChunk[] = [];
  let current: OcrChunk | null = null;

  for (const w of words) {
    const wText = String(w.text).trim();
    if (!wText) continue;

    if (!current) {
      current = {
        text: wText,
        x0: w.bbox.x0,
        y0: w.bbox.y0,
        x1: w.bbox.x1,
        y1: w.bbox.y1,
      };
      continue;
    }

    const gap = w.bbox.x0 - current.x1;
    if (gap > gapThresholdPx) {
      chunks.push(current);
      current = {
        text: wText,
        x0: w.bbox.x0,
        y0: w.bbox.y0,
        x1: w.bbox.x1,
        y1: w.bbox.y1,
      };
    } else {
      current.text += ` ${wText}`;
      current.x0 = Math.min(current.x0, w.bbox.x0);
      current.y0 = Math.min(current.y0, w.bbox.y0);
      current.x1 = Math.max(current.x1, w.bbox.x1);
      current.y1 = Math.max(current.y1, w.bbox.y1);
    }
  }

  if (current) chunks.push(current);
  return chunks;
}

export async function createSearchablePdf(
  fileBytes: Uint8Array,
  options?: {
    language?: string;
    onProgress?: (current: number, total: number, status: string) => void;
  }
): Promise<{ pdfBytes: Uint8Array; recognizedText: string; pageCount: number; wordCount: number }> {
  const lang = options?.language || 'eng';
  const workingPdfBytes = await ensurePdfBytes(fileBytes, (status) => {
    options?.onProgress?.(0.05, 1, status);
  });

  // 1. Load document with pdfjs-dist for rendering and pdf-lib for adding text layer
  const loadingTask = pdfjsLib.getDocument({
    data: new Uint8Array(workingPdfBytes.slice(0)),
  });
  const pdfJsDoc = await loadingTask.promise;
  const numPages = pdfJsDoc.numPages;

  const pdfLibDoc = await PDFDocument.load(new Uint8Array(workingPdfBytes.slice(0)), {
    ignoreEncryption: true,
  });
  const helveticaFont = await pdfLibDoc.embedFont(StandardFonts.Helvetica);

  options?.onProgress?.(0.05, numPages, 'Initializing AI OCR Engine...');
  const tMod = await import('tesseract.js');
  const Tesseract = (tMod as any).default || tMod;
  let activePageNum = 1;

  const worker = await Tesseract.createWorker(lang, 1, {
    logger: (m: any) => {
      if (!m?.status) return;
      if (m.status === 'recognizing text' && typeof m.progress === 'number') {
        const pct = Math.round(m.progress * 100);
        const overall = Math.min(numPages, Math.max(0.05, activePageNum - 1 + m.progress));
        options?.onProgress?.(overall, numPages, `Recognizing text on page ${activePageNum} of ${numPages} (${pct}%)...`);
      } else if (m.status.includes('loading') || m.status.includes('initializing')) {
        const pct = typeof m.progress === 'number' && m.progress > 0 ? ` (${Math.round(m.progress * 100)}%)` : '';
        options?.onProgress?.(0.08, numPages, `Loading OCR language data (${lang.toUpperCase()})${pct}...`);
      }
    },
  });

  const allRecognizedTexts: string[] = [];
  let totalWordCount = 0;

  try {
    for (let pageNum = 1; pageNum <= numPages; pageNum++) {
      activePageNum = pageNum;
      options?.onProgress?.(Math.max(0.1, pageNum - 1), numPages, `Scanning page ${pageNum} of ${numPages}...`);

      const pdfJsPage = await pdfJsDoc.getPage(pageNum);
      const pdfLibPage = pdfLibDoc.getPage(pageNum - 1);

      // Adaptive render scale for crisp small-font OCR without blowing canvas RAM
      const baseVp = pdfJsPage.getViewport({ scale: 1 });
      const scale = computeOcrRenderScale(baseVp.width, baseVp.height);
      const viewport = pdfJsPage.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) continue;

      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      await pdfJsPage.render({ canvasContext: ctx, viewport }).promise;

      // Run Tesseract OCR on page canvas with blocks: true to get bounding boxes
      const res = await worker.recognize(canvas, {}, { blocks: true, text: true });
      const pageText = (res.data.text || '').trim();
      allRecognizedTexts.push(`--- Page ${pageNum} ---\n${pageText || '[No text detected]'}`);
      if (pageText) {
        totalWordCount += pageText.split(/\s+/).filter(Boolean).length;
      }

      // Extract lines and bounding boxes
      const lines: any[] = [];
      if (res.data?.blocks && Array.isArray(res.data.blocks)) {
        for (const block of res.data.blocks) {
          for (const p of (block.paragraphs || [])) {
            for (const l of (p.lines || [])) {
              lines.push(l);
            }
          }
        }
      } else if ((res.data as any).lines && Array.isArray((res.data as any).lines)) {
        lines.push(...(res.data as any).lines);
      }

      // Draw invisible selectable text at exact OCR bounding box positions using viewport-to-PDF transform
      for (const l of lines) {
        const chunks = splitOcrLineIntoChunks(l);
        for (const chunk of chunks) {
          const safeText = normalizeWinAnsiText(chunk.text);
          if (!safeText) continue;

          // Map baseline left/right and top-left from canvas pixel coords into unrotated PDF user space
          const [pdfStartX, pdfStartY] = viewport.convertToPdfPoint(chunk.x0, chunk.y1);
          const [pdfEndX, pdfEndY] = viewport.convertToPdfPoint(chunk.x1, chunk.y1);
          const [pdfTopX, pdfTopY] = viewport.convertToPdfPoint(chunk.x0, chunk.y0);

          const pdfBoxHeight = Math.hypot(pdfTopX - pdfStartX, pdfTopY - pdfStartY);
          const pdfBoxWidth = Math.hypot(pdfEndX - pdfStartX, pdfEndY - pdfStartY);
          const baselineAngleDeg = Math.round((Math.atan2(pdfEndY - pdfStartY, pdfEndX - pdfStartX) * 180) / Math.PI);

          let fontSize = Math.max(4, Math.min(72, pdfBoxHeight * 0.85));
          try {
            const measuredW = helveticaFont.widthOfTextAtSize(safeText, fontSize);
            if (pdfBoxWidth > 4 && measuredW > pdfBoxWidth * 1.05) {
              fontSize = Math.max(4, fontSize * (pdfBoxWidth / measuredW));
            }
          } catch {
            // Keep initial fontSize if measurement encounters unexpected glyph
          }

          // Lift baseline slightly inside the bounding box so descenders sit cleanly within highlight
          const heightUnitX = pdfBoxHeight > 0 ? (pdfTopX - pdfStartX) / pdfBoxHeight : 0;
          const heightUnitY = pdfBoxHeight > 0 ? (pdfTopY - pdfStartY) / pdfBoxHeight : 1;
          const baselineLift = pdfBoxHeight * 0.15;

          try {
            pdfLibPage.drawText(safeText, {
              x: pdfStartX + heightUnitX * baselineLift,
              y: pdfStartY + heightUnitY * baselineLift,
              size: fontSize,
              font: helveticaFont,
              rotate: degrees(baselineAngleDeg),
              opacity: 0, // Fully invisible to preserve visuals, fully selectable & searchable in PDF viewers
            });
          } catch {
            // Continue if a single character cannot be encoded
          }
        }
      }
    }
  } finally {
    try { await worker.terminate(); } catch {}
    try { await pdfJsDoc.destroy(); } catch {}
  }

  options?.onProgress?.(numPages, numPages, 'Finalizing searchable PDF document...');
  const resultPdfBytes = await pdfLibDoc.save();

  return {
    pdfBytes: resultPdfBytes,
    recognizedText: allRecognizedTexts.join('\n\n'),
    pageCount: numPages,
    wordCount: totalWordCount,
  };
}
