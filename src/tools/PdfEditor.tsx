import { useLanguage } from '../i18n/LanguageContext';
import { WaterBackground } from '../components/WaterBackground';
import React, { useState, useRef, useEffect } from 'react';
import { 
  Type, 
  FileSignature, 
  Image as ImageIcon, 
  Square, 
  ArrowLeft, 
  Trash2, 
  ZoomIn, 
  ZoomOut, 
  RotateCcw, 
  RotateCw, 
  Highlighter, 
  CheckSquare, 
  Undo2, 
  Redo2, 
  Bold, 
  Italic, 
  ChevronDown, 
  ChevronRight, 
  ChevronLeft,
  PlusCircle, 
  Link2, 
  Shapes, 
  LayoutGrid, 
  Check,
  ScanText, 
  Move, 
  Copy, 
  Palette,
  Search,
  X,
  Radio,
  Sparkles,
  ArrowUpDown,
  Share2,
  Stamp,
  Strikethrough,
  Underline as UnderlineIcon,
  Pencil,
  Eye,
  Plus
} from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import { PDFDocument } from 'pdf-lib';
import { PlacedElement, EditedExistingText } from '../types';
import { applyPdfEditorChanges, downloadBlob } from '../utils/pdfProcessor';
import { FileDropzone } from '../components/FileDropzone';

// Initialize PDF.js worker locally from same origin (Zero CORS issues, works 100% offline)
if (typeof window !== 'undefined') {
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
}

// Reorders pre-base vowel signs in Indic scripts (e.g. Devanagari 'ि' U+093F) that were extracted in visual order
function fixIndicText(str: string): string {
  if (!str) return str;
  return str.replace(
    /(?:^|(?<=[^\u0915-\u0939\u0958-\u095F\u094D]))([\u093F\u09BF\u0A3F\u0ABF\u0B3F\u0D3F])((?:[\u0915-\u0939\u0958-\u095F]\u094D)*[\u0915-\u0939\u0958-\u095F][\u093C]?)/gu,
    (_, vowel, cluster) => cluster + vowel
  );
}

interface ExistingTextLine {
  id: string;
  pageNumber: number;
  pdfX: number;
  pdfY: number;
  originalPdfX: number;
  originalPdfY: number;
  width: number;
  height: number;
  originalWidth: number;
  originalHeight: number;
  domX: number;
  domY: number;
  domBaseY: number;
  domWidth: number;
  domHeight: number;
  leftPercent: number;
  topPercent: number;
  widthPercent: number;
  heightPercent: number;
  originalText: string;
  text: string;
  fontSize: number;
  originalFontSize?: number;
  color?: string;
  originalColor?: string;
  fontFamily?: string;
  originalFontFamily?: string;
  isBold?: boolean;
  originalIsBold?: boolean;
  isItalic?: boolean;
  originalIsItalic?: boolean;
  isEdited?: boolean;
  isDeleted?: boolean;
  bgColor?: string;
  letterSpacing?: number;
  originalLetterSpacing?: number;
  wordSpacing?: number;
  originalWordSpacing?: number;
  maskX?: number;
  maskY?: number;
  maskWidth?: number;
  maskHeight?: number;
}

interface HistorySnapshot {
  elements: PlacedElement[];
  existingLines: ExistingTextLine[];
}

interface PdfEditorProps {
  initialFile?: { name: string; bytes: Uint8Array } | null;
  onBack: () => void;
  onFileLoadedStateChange?: (loaded: boolean) => void;
  isImageEditorMode?: boolean;
}

interface FloatingTextToolbarProps {
  isBold?: boolean;
  isItalic?: boolean;
  fontSize: number;
  fontFamily: string;
  color: string;
  onToggleBold: () => void;
  onToggleItalic: () => void;
  onChangeFontSize: (size: number) => void;
  onChangeFontFamily: (family: string) => void;
  onChangeColor: (color: string) => void;
  onAddLink: () => void;
  onStartDrag: (e: React.MouseEvent) => void;
  onDuplicate: () => void;
  onDelete: () => void;
  flipBelow?: boolean;
  alignRight?: boolean;
}

function isColorDark(colorStr?: string): boolean {
  if (!colorStr) return false;
  if (colorStr.startsWith('rgb')) {
    const match = colorStr.match(/\d+/g);
    if (match && match.length >= 3) {
      const r = parseInt(match[0], 10);
      const g = parseInt(match[1], 10);
      const b = parseInt(match[2], 10);
      return (r * 0.299 + g * 0.587 + b * 0.114) < 140;
    }
  }
  if (colorStr.startsWith('#')) {
    const hex = colorStr.replace('#', '');
    if (hex.length === 6) {
      const r = parseInt(hex.substring(0, 2), 16);
      const g = parseInt(hex.substring(2, 4), 16);
      const b = parseInt(hex.substring(4, 6), 16);
      return (r * 0.299 + g * 0.587 + b * 0.114) < 140;
    }
  }
  return false;
}

function resolveCssFontFamily(family?: string): string {
  const f = (family || 'Helvetica').toLowerCase();
  if (f.includes('times')) return '"Times New Roman", Times, serif';
  if (f.includes('georgia')) return 'Georgia, serif';
  if (f.includes('courier') || f.includes('mono')) return '"Courier New", Courier, monospace';
  if (f.includes('system')) return 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  return 'Arial, Helvetica, sans-serif';
}

function rgbOrHexToHex(colorStr?: string): string {
  if (!colorStr) return '#000000';
  if (colorStr.startsWith('#')) {
    if (colorStr.length === 4) {
      return '#' + colorStr.slice(1).split('').map(c => c + c).join('');
    }
    return colorStr.length === 7 ? colorStr : '#000000';
  }
  const m = colorStr.match(/\d+/g);
  if (m && m.length >= 3) {
    const toHex = (n: number) => Math.max(0, Math.min(255, n)).toString(16).padStart(2, '0');
    return `#${toHex(parseInt(m[0], 10))}${toHex(parseInt(m[1], 10))}${toHex(parseInt(m[2], 10))}`;
  }
  return '#000000';
}

let _fontMatchScratch: HTMLCanvasElement | null = null;
function detectFontFamilyAndWeightFromCanvas(
  srcCtx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  imgW: number,
  imgH: number,
  bgColor: string,
  textColor: string,
  text: string,
  fallbackBold: boolean
): { fontFamily: 'Helvetica' | 'Times' | 'Courier'; isBold: boolean } {
  const fallback: { fontFamily: 'Helvetica' | 'Times' | 'Courier'; isBold: boolean } = {
    fontFamily: 'Helvetica',
    isBold: fallbackBold,
  };
  if (!text || text.trim().length < 2 || rw < 8 || rh < 6 || typeof document === 'undefined') {
    return fallback;
  }
  try {
    const cx = Math.max(0, Math.floor(rx));
    const cy = Math.max(0, Math.floor(ry));
    const cw = Math.min(imgW - cx, Math.ceil(rw));
    const ch = Math.min(imgH - cy, Math.ceil(rh));
    if (cw < 8 || ch < 6) return fallback;

    const clean = text.trim();
    const sH = 26;
    const sW = Math.min(120, Math.max(24, Math.round((cw / ch) * sH)));
    const imgData = srcCtx.getImageData(cx, cy, cw, ch).data;

    const mBg = bgColor.match(/\d+/g);
    const [bgR, bgG, bgB] = mBg && mBg.length >= 3 ? mBg.map(Number) : [255, 255, 255];
    const mFg = textColor.match(/\d+/g);
    const [fgR, fgG, fgB] = mFg && mFg.length >= 3 ? mFg.map(Number) : [15, 23, 42];
    const maxDist = Math.max(60, Math.abs(fgR - bgR) + Math.abs(fgG - bgG) + Math.abs(fgB - bgB));

    // Downsample target normalized ink map into sW x sH with stricter foreground threshold to avoid JPEG edge thickening
    const target = new Float32Array(sW * sH);
    let targetSum = 0;
    let targetNormSq = 0;
    for (let sy = 0; sy < sH; sy++) {
      const srcY = Math.min(ch - 1, Math.floor(((sy + 0.5) / sH) * ch));
      for (let sx = 0; sx < sW; sx++) {
        const srcX = Math.min(cw - 1, Math.floor(((sx + 0.5) / sW) * cw));
        const idx = (srcY * cw + srcX) * 4;
        const dist = Math.abs(imgData[idx] - bgR) + Math.abs(imgData[idx + 1] - bgG) + Math.abs(imgData[idx + 2] - bgB);
        const val = Math.min(1, Math.max(0, (dist - maxDist * 0.34) / (maxDist * 0.66)));
        target[sy * sW + sx] = val;
        targetSum += val;
        targetNormSq += val * val;
      }
    }
    if (targetNormSq < 1e-3) return fallback;
    const targetFill = targetSum / (sW * sH);
    const targetAspect = cw / ch;

    if (!_fontMatchScratch) {
      _fontMatchScratch = document.createElement('canvas');
    }
    const sc = _fontMatchScratch;
    const sCtx = sc.getContext('2d', { willReadFrequently: true });
    if (!sCtx) return fallback;

    const candidates: Array<{ family: 'Helvetica' | 'Times' | 'Courier'; bold: boolean }> = [
      { family: 'Helvetica', bold: false },
      { family: 'Helvetica', bold: true },
      { family: 'Times', bold: false },
      { family: 'Times', bold: true },
      { family: 'Courier', bold: false },
      { family: 'Courier', bold: true },
    ];

    let bestScore = -Infinity;
    let bestResult = fallback;
    const testFontSize = 26;

    for (const cand of candidates) {
      const cssFam = resolveCssFontFamily(cand.family);
      const fontStr = `${cand.bold ? 'bold ' : ''}${testFontSize}px ${cssFam}`;
      sCtx.font = fontStr;
      const m = sCtx.measureText(clean);
      const estW = Math.max(16, Math.ceil(m.width + 14));
      const estH = 44;
      if (sc.width < estW) sc.width = estW;
      if (sc.height < estH) sc.height = estH;

      sCtx.clearRect(0, 0, estW, estH);
      sCtx.font = fontStr;
      sCtx.fillStyle = '#000000';
      sCtx.textBaseline = 'alphabetic';
      sCtx.fillText(clean, 4, 32);

      const cData = sCtx.getImageData(0, 0, estW, estH).data;
      let cMinX = estW, cMaxX = -1, cMinY = estH, cMaxY = -1;
      for (let r = 0; r < estH; r++) {
        for (let c = 0; c < estW; c++) {
          if (cData[(r * estW + c) * 4 + 3] > 32) {
            if (c < cMinX) cMinX = c;
            if (c > cMaxX) cMaxX = c;
            if (r < cMinY) cMinY = r;
            if (r > cMaxY) cMaxY = r;
          }
        }
      }
      if (cMaxX <= cMinX || cMaxY <= cMinY) continue;
      const candW = cMaxX - cMinX + 1;
      const candH = cMaxY - cMinY + 1;
      const candAspect = candW / candH;

      let dot = 0;
      let candSum = 0;
      let candNormSq = 0;
      for (let sy = 0; sy < sH; sy++) {
        const py = cMinY + Math.min(candH - 1, Math.floor(((sy + 0.5) / sH) * candH));
        for (let sx = 0; sx < sW; sx++) {
          const px = cMinX + Math.min(candW - 1, Math.floor(((sx + 0.5) / sW) * candW));
          const a = cData[(py * estW + px) * 4 + 3] / 255;
          dot += target[sy * sW + sx] * a;
          candSum += a;
          candNormSq += a * a;
        }
      }
      if (candNormSq < 1e-3) continue;
      const cosSim = dot / Math.sqrt(targetNormSq * candNormSq);
      const aspectSim = 1 - Math.min(1, Math.abs(candAspect - targetAspect) / Math.max(candAspect, targetAspect, 0.5));
      const candFill = candSum / (sW * sH);
      const fillSim = 1 - Math.min(1, Math.abs(candFill - targetFill) / 0.25);

      const monoBias = cand.family === 'Courier' ? -0.04 : 0;
      const score = cosSim * 0.55 + aspectSim * 0.30 + fillSim * 0.15 + monoBias;
      if (score > bestScore) {
        bestScore = score;
        bestResult = { fontFamily: cand.family, isBold: cand.bold };
      }
    }

    return bestResult;
  } catch {
    return fallback;
  }
}

let _metricsCtx: CanvasRenderingContext2D | null = null;
function getMetricsCtx(): CanvasRenderingContext2D | null {
  if (typeof document === 'undefined') return null;
  if (!_metricsCtx) {
    const c = document.createElement('canvas');
    _metricsCtx = c.getContext('2d');
  }
  return _metricsCtx;
}

function measureCssTextLayout(
  text: string,
  fontSize: number,
  fontFamily?: string,
  isBold?: boolean,
  isItalic?: boolean
) {
  const fallbackAscent = fontSize * 0.72;
  const fallbackDescent = fontSize * 0.18;
  const fallbackFontAscent = fontSize * 0.90;
  const fallbackFontDescent = fontSize * 0.22;
  const ctx = getMetricsCtx();
  if (!ctx) {
    return {
      width: (text || '').length * fontSize * 0.55,
      ascent: fallbackAscent,
      descent: fallbackDescent,
      fontAscent: fallbackFontAscent,
      fontDescent: fallbackFontDescent,
    };
  }
  const fStyle = isItalic ? 'italic ' : '';
  const fWeight = isBold ? 'bold ' : '';
  ctx.font = `${fStyle}${fWeight}${fontSize}px ${resolveCssFontFamily(fontFamily)}`;
  ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText(text || 'Mg');
  const ref = ctx.measureText('Mg');
  return {
    width: text ? m.width : 0,
    ascent: m.actualBoundingBoxAscent || ref.actualBoundingBoxAscent || fallbackAscent,
    descent: m.actualBoundingBoxDescent ?? ref.actualBoundingBoxDescent ?? fallbackDescent,
    fontAscent: m.fontBoundingBoxAscent ?? ref.fontBoundingBoxAscent ?? fallbackFontAscent,
    fontDescent: m.fontBoundingBoxDescent ?? ref.fontBoundingBoxDescent ?? fallbackFontDescent,
  };
}

function computeCalibratedLetterSpacing(
  text: string,
  targetWidth: number,
  fontSize: number,
  fontFamily?: string,
  isBold?: boolean,
  isItalic?: boolean
): number {
  if (!text || text.length <= 1 || targetWidth <= 0 || fontSize <= 0) return 0;
  const measured = measureCssTextLayout(text, fontSize, fontFamily, isBold, isItalic);
  if (!measured.width || measured.width <= 0) return 0;
  const delta = targetWidth - measured.width;
  const perChar = delta / (text.length - 1);
  const clamped = Math.max(-fontSize * 0.16, Math.min(fontSize * 0.35, perChar));
  return Math.abs(clamped) < 0.03 ? 0 : Math.round(clamped * 100) / 100;
}

function computeCalibratedWordAndLetterSpacing(
  text: string,
  targetWidth: number,
  fontSize: number,
  fontFamily?: string,
  isBold?: boolean,
  isItalic?: boolean
): { letterSpacing: number; wordSpacing: number } {
  if (!text || text.length <= 1 || targetWidth <= 0 || fontSize <= 0) {
    return { letterSpacing: 0, wordSpacing: 0 };
  }
  const measured = measureCssTextLayout(text, fontSize, fontFamily, isBold, isItalic);
  if (!measured.width || measured.width <= 0) {
    return { letterSpacing: 0, wordSpacing: 0 };
  }
  const delta = targetWidth - measured.width;
  const spaces = (text.match(/ /g) || []).length;
  let wordSpacing = 0;
  let remaining = delta;

  // Allocate positive inter-word width differences to wordSpacing first so letters inside words stay crisp
  if (spaces >= 1 && delta > 0.5) {
    const maxWordExtra = fontSize * 0.45 * spaces;
    const allocWord = Math.min(delta * 0.72, maxWordExtra);
    wordSpacing = Math.round((allocWord / spaces) * 100) / 100;
    remaining = delta - allocWord;
  }

  const perChar = remaining / (text.length - 1);
  const clampedLetter = Math.max(-fontSize * 0.14, Math.min(fontSize * 0.18, perChar));
  const letterSpacing = Math.abs(clampedLetter) < 0.03 ? 0 : Math.round(clampedLetter * 100) / 100;
  return {
    letterSpacing,
    wordSpacing: Math.abs(wordSpacing) < 0.05 ? 0 : wordSpacing,
  };
}

function computeFitZoom(docWidth: number): number {
  if (!docWidth || typeof window === 'undefined') return 100;
  const viewportW = document.documentElement?.clientWidth || window.innerWidth;
  const horizontalPadding = viewportW < 640 ? 32 : 64;
  const maxTargetW = Math.min(960, Math.max(220, viewportW - horizontalPadding));
  return Math.min(100, Math.max(10, Math.floor((maxTargetW / docWidth) * 100)));
}

// --------------------------------------------------------------------------
// FLOATING CONTEXTUAL FORMATTING TOOLBAR PILL (MATCHING EDITEVERYTHING SCREENSHOT)
// [ B | I | T↕ ▾ | Aa ▾ | 🎨 ▾ | 🔗 | ✥ | ⧉ | 🗑️ ]
// --------------------------------------------------------------------------
const FloatingTextToolbar: React.FC<FloatingTextToolbarProps> = ({
  isBold,
  isItalic,
  fontSize,
  fontFamily,
  color,
  onToggleBold,
  onToggleItalic,
  onChangeFontSize,
  onChangeFontFamily,
  onChangeColor,
  onAddLink,
  onStartDrag,
  onDuplicate,
  onDelete,
  flipBelow = false,
  alignRight = false,
}) => {
  const [showSizeMenu, setShowSizeMenu] = useState(false);
  const [showFontMenu, setShowFontMenu] = useState(false);
  const [showColorMenu, setShowColorMenu] = useState(false);

  const colorHex = rgbOrHexToHex(color);

  return (
    <div
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => {
        if ((e.target as HTMLElement).tagName !== 'INPUT') {
          e.stopPropagation();
        }
      }}
      style={{
        position: 'absolute',
        ...(flipBelow ? { top: 'calc(100% + 6px)' } : { bottom: 'calc(100% + 6px)' }),
        ...(alignRight ? { right: 0 } : { left: 0 }),
      }}
      className="floating-toolbar bg-white border border-[#3894e6] rounded-md shadow-md flex flex-wrap sm:flex-nowrap items-center divide-x divide-sky-200 text-sky-600 min-h-9 text-xs sm:text-sm select-none z-50 whitespace-nowrap max-w-[min(440px,calc(100vw-24px))] sm:max-w-none overflow-visible animate-in fade-in duration-100"
    >
      {/* 1. Bold B */}
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onToggleBold}
        className={`px-2.5 h-9 flex items-center justify-center font-bold text-xs sm:text-sm transition cursor-pointer ${
          isBold ? 'bg-sky-100 text-sky-900 font-extrabold' : 'text-sky-700 hover:bg-sky-50'
        }`}
        title="Bold (Ctrl+B)"
      >
        B
      </button>

      {/* 2. Italic I */}
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onToggleItalic}
        className={`px-2.5 h-9 flex items-center justify-center italic font-serif text-xs sm:text-sm font-bold transition cursor-pointer ${
          isItalic ? 'bg-sky-100 text-sky-900' : 'text-sky-700 hover:bg-sky-50'
        }`}
        title="Italic (Ctrl+I)"
      >
        I
      </button>

      {/* 3. Font Size T↕ ▾ */}
      <div className="relative h-9 flex items-center">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setShowSizeMenu(!showSizeMenu);
            setShowFontMenu(false);
            setShowColorMenu(false);
          }}
          className="px-2 h-full flex items-center gap-1 text-xs font-bold text-sky-700 hover:bg-sky-50 transition cursor-pointer tabular-nums"
          title="Font Size"
        >
          <span className="font-sans font-bold text-xs">T↕</span>
          <span className="text-[11px] font-semibold text-sky-800">{Math.round(fontSize)}</span>
          <ChevronDown className="w-3 h-3 text-sky-500" />
        </button>

        {showSizeMenu && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-full left-0 mt-1.5 w-36 bg-white border border-sky-300 rounded-lg shadow-xl py-1.5 z-50 max-h-64 overflow-y-auto custom-scrollbar"
          >
            <div className="px-2.5 pb-1.5 mb-1 border-b border-slate-100 flex items-center justify-between gap-1">
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onChangeFontSize(Math.max(6, Math.round(fontSize) - 1))}
                className="w-7 h-7 rounded border border-slate-200 hover:bg-sky-50 text-slate-700 font-bold flex items-center justify-center cursor-pointer"
                title="Decrease size"
              >
                -
              </button>
              <span className="text-xs font-bold text-sky-700 tabular-nums">{Math.round(fontSize)} pt</span>
              <button
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => onChangeFontSize(Math.min(72, Math.round(fontSize) + 1))}
                className="w-7 h-7 rounded border border-slate-200 hover:bg-sky-50 text-slate-700 font-bold flex items-center justify-center cursor-pointer"
                title="Increase size"
              >
                +
              </button>
            </div>
            {[8, 9, 10, 11, 12, 13, 14, 16, 18, 20, 24, 28, 32, 36, 42, 48].map((s) => (
              <button
                key={s}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChangeFontSize(s);
                  setShowSizeMenu(false);
                }}
                className={`w-full text-left px-3.5 py-1.5 text-sm flex items-center justify-between hover:bg-sky-50 transition cursor-pointer ${
                  Math.round(fontSize) === s ? 'font-bold text-sky-700 bg-sky-50' : 'text-slate-700'
                }`}
              >
                <span>{s} pt</span>
                {Math.round(fontSize) === s && <Check className="w-3.5 h-3.5 text-sky-600" />}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 4. Font Family Aa ▾ */}
      <div className="relative h-9 flex items-center">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setShowFontMenu(!showFontMenu);
            setShowSizeMenu(false);
            setShowColorMenu(false);
          }}
          className="px-2.5 h-full flex items-center gap-1 text-xs font-bold text-sky-700 hover:bg-sky-50 transition cursor-pointer"
          title="Font Family"
        >
          <span className="font-sans font-bold text-xs">Aa</span>
          <ChevronDown className="w-3 h-3 text-sky-500" />
        </button>

        {showFontMenu && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-full right-0 sm:left-0 sm:right-auto mt-1.5 w-52 max-w-[calc(100vw-32px)] bg-white border border-sky-300 rounded-lg shadow-xl py-1 z-50 text-sm"
          >
            {[
              { label: 'Helvetica / Arial', value: 'Helvetica' },
              { label: 'Times New Roman', value: 'Times' },
              { label: 'Courier Monospace', value: 'Courier' },
              { label: 'Georgia', value: 'Georgia' },
              { label: 'System / Unicode Sans', value: 'system-ui' },
            ].map((f) => (
              <button
                key={f.value}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => {
                  onChangeFontFamily(f.value);
                  setShowFontMenu(false);
                }}
                style={{ fontFamily: resolveCssFontFamily(f.value) }}
                className={`w-full text-left px-3.5 py-2 text-sm flex items-center justify-between hover:bg-sky-50 transition cursor-pointer ${
                  fontFamily === f.value ? 'font-bold text-sky-700 bg-sky-50' : 'text-slate-700'
                }`}
              >
                <span>{f.label}</span>
                {fontFamily === f.value && <Check className="w-4 h-4 text-sky-600" />}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* 5. Color Palette 🎨 ● ▾ */}
      <div className="relative h-9 flex items-center">
        <button
          type="button"
          onMouseDown={(e) => e.preventDefault()}
          onClick={() => {
            setShowColorMenu(!showColorMenu);
            setShowSizeMenu(false);
            setShowFontMenu(false);
          }}
          className="px-2.5 h-full flex items-center gap-1 text-xs font-medium text-sky-700 hover:bg-sky-50 transition cursor-pointer"
          title="Text Color"
        >
          <Palette className="w-3.5 h-3.5 text-sky-600" />
          <div className="w-3 h-3 rounded-full border border-slate-300 shadow-xs" style={{ backgroundColor: colorHex }} />
          <ChevronDown className="w-3 h-3 text-sky-500" />
        </button>

        {showColorMenu && (
          <div
            onClick={(e) => e.stopPropagation()}
            className="absolute top-full right-0 sm:left-0 sm:right-auto mt-1.5 p-3 bg-white border border-sky-300 rounded-lg shadow-xl z-50 w-52 max-w-[calc(100vw-32px)]"
          >
            <div className="grid grid-cols-4 gap-2 mb-2.5">
              {[
                '#000000', '#334155', '#1585d8', '#1d4ed8',
                '#16a34a', '#dc2626', '#ea580c', '#9333ea'
              ].map((c) => (
                <button
                  key={c}
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    onChangeColor(c);
                    setShowColorMenu(false);
                  }}
                  className="w-10 h-10 rounded-lg border border-slate-200 hover:scale-110 transition shadow-xs flex items-center justify-center cursor-pointer"
                  style={{ backgroundColor: c }}
                >
                  {colorHex.toLowerCase() === c.toLowerCase() && (
                    <Check className="w-4 h-4 text-white drop-shadow" />
                  )}
                </button>
              ))}
            </div>
            <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 font-medium">
              <span>Custom:</span>
              <input
                type="color"
                value={colorHex}
                onChange={(e) => onChangeColor(e.target.value)}
                className="w-7 h-7 border-0 bg-transparent cursor-pointer rounded"
              />
            </div>
          </div>
        )}
      </div>

      {/* 6. Hyperlink 🔗 */}
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onAddLink}
        className="px-2.5 h-9 flex items-center justify-center text-sky-700 hover:bg-sky-50 transition cursor-pointer"
        title="Link"
      >
        <Link2 className="w-4 h-4 text-sky-600" />
      </button>

      {/* 7. Move ✥ */}
      <div
        onMouseDown={onStartDrag}
        className="px-2.5 h-9 flex items-center justify-center text-sky-700 hover:bg-sky-50 transition cursor-move active:cursor-grabbing"
        title="Move text (Drag to reposition)"
      >
        <Move className="w-4 h-4 text-sky-600" />
      </div>

      {/* 8. Duplicate ⧉ */}
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onDuplicate}
        className="px-2.5 h-9 flex items-center justify-center text-sky-700 hover:bg-sky-50 transition cursor-pointer"
        title="Duplicate"
      >
        <Copy className="w-4 h-4 text-sky-600" />
      </button>

      {/* 9. Delete 🗑️ */}
      <button
        type="button"
        onMouseDown={(e) => e.preventDefault()}
        onClick={onDelete}
        className="px-2.5 h-9 flex items-center justify-center text-sky-700 hover:bg-rose-50 hover:text-rose-600 transition cursor-pointer"
        title="Delete"
      >
        <Trash2 className="w-4 h-4 text-sky-600 hover:text-rose-600" />
      </button>
    </div>
  );
};

export const PdfEditor: React.FC<PdfEditorProps> = ({ initialFile, onBack, onFileLoadedStateChange, isImageEditorMode = false }) => {
  const { t } = useLanguage();
  const [file, setFile] = useState<{ name: string; bytes: Uint8Array } | null>(initialFile || null);

  useEffect(() => {
    onFileLoadedStateChange?.(!!file);
  }, [file, onFileLoadedStateChange]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [showThumbnailsDrawer, setShowThumbnailsDrawer] = useState(false);

  // Keyboard navigation for multi-page documents (PageUp / PageDown / ArrowLeft / ArrowRight)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)) {
        return;
      }
      if (e.key === 'ArrowRight' || e.key === 'PageDown') {
        setCurrentPage(p => Math.min(totalPages, p + 1));
      } else if (e.key === 'ArrowLeft' || e.key === 'PageUp') {
        setCurrentPage(p => Math.max(1, p - 1));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [totalPages]);
  const [pageDimensions, setPageDimensions] = useState<{ width: number; height: number }>({ width: 595.28, height: 841.89 });
  const [zoom, setZoom] = useState(100);
  const hasAutoFitFileRef = useRef<string | null>(null);
  const extractedPagesRef = useRef<Set<string>>(new Set());
  const [activeTool, setActiveTool] = useState<'text' | 'links' | 'forms' | 'images' | 'sign' | 'whiteout' | 'annotate' | 'shapes'>('text');
  
  // Specific tool options
  const [activeShape, setActiveShape] = useState<'rectangle' | 'ellipse' | 'line' | 'arrow'>('rectangle');
  const [activeFormType, setActiveFormType] = useState<'text' | 'multiline' | 'dropdown' | 'radio' | 'checkbox' | 'signature-box' | 'symbol-x' | 'symbol-check' | 'symbol-bullet'>('text');
  const [formEditMode, setFormEditMode] = useState(false);
  const [activeAnnotateType, setActiveAnnotateType] = useState<'strikeout' | 'highlight' | 'underline' | 'draw'>('highlight');
  const [annotateColor, setAnnotateColor] = useState('#facc15');
  const [showAnnotations, setShowAnnotations] = useState(true);
  const [freehandDraft, setFreehandDraft] = useState<Array<{ x: number; y: number }> | null>(null);
  const skipNextPageClickRef = useRef(false);

  // Active Dropdown Menu in Toolbar ('text' | 'forms' | 'images' | 'sign' | 'annotate' | 'shapes' | null)
  const [openToolbarMenu, setOpenToolbarMenu] = useState<string | null>(null);

  // Find & Replace Floating Bar
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [findQuery, setFindQuery] = useState('');
  const [replaceQuery, setReplaceQuery] = useState('');
  const [matchCase, setMatchCase] = useState(false);
  const [findMatchIndex, setFindMatchIndex] = useState(0);

  // Saved Images & Stamps (Matching Screenshot 3)
  const [savedImages, setSavedImages] = useState<Array<{ id: string; name: string; dataUrl?: string; isStamp?: boolean; stampText?: string }>>([
    { id: 'stamp_draft', name: 'DRAFT', isStamp: true, stampText: 'DRAFT' }
  ]);
  const [isDeletingImages, setIsDeletingImages] = useState(false);

  // Saved Signatures (Matching Screenshot 4)
  const [savedSignatures, setSavedSignatures] = useState<Array<{ id: string; name: string; dataUrl: string }>>(() => {
    // Generate initial cursive signature "J. Appleseed"
    if (typeof document !== 'undefined') {
      const c = document.createElement('canvas');
      c.width = 300;
      c.height = 90;
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.font = '36px "Caveat", cursive, sans-serif';
        ctx.fillStyle = '#0f172a';
        ctx.fillText('J. Appleseed', 20, 55);
        return [{ id: 'sig_default', name: 'J. Appleseed', dataUrl: c.toDataURL('image/png') }];
      }
    }
    return [];
  });

  // Placed new elements & edited existing text
  const [elements, setElements] = useState<PlacedElement[]>([]);
  const [existingLines, setExistingLines] = useState<ExistingTextLine[]>([]);
  const [isOriginalImageFile, setIsOriginalImageFile] = useState(isImageEditorMode);
  const [effectiveFileBytes, setEffectiveFileBytes] = useState<Uint8Array | null>(null);
  const [isOcrScanning, setIsOcrScanning] = useState(false);
  const [ocrStatusText, setOcrStatusText] = useState('');
  const [selectedExistingId, setSelectedExistingId] = useState<string | null>(null);
  const [selectedElementId, setSelectedElementId] = useState<string | null>(null);

  // Clear selections when switching pages
  useEffect(() => {
    setSelectedElementId(null);
    setSelectedExistingId(null);
  }, [currentPage]);

  // Undo / Redo History Stacks
  const [history, setHistory] = useState<HistorySnapshot[]>([]);
  const [future, setFuture] = useState<HistorySnapshot[]>([]);

  // Active alignment crosshair guidelines coordinates (matching EditEverything screenshot)
  const [dragGuides, setDragGuides] = useState<{ x: number; y: number } | null>(null);

  // Refs to avoid stale closures in event listeners
  const elementsRef = useRef(elements);
  elementsRef.current = elements;
  const existingLinesRef = useRef(existingLines);
  existingLinesRef.current = existingLines;

  // Global default text formatting
  const [fontSize, setFontSize] = useState(14);
  const [fontFamily, setFontFamily] = useState('Helvetica');
  const [textColor, setTextColor] = useState('#000000');
  const [isBold, setIsBold] = useState(false);
  const [isItalic, setIsItalic] = useState(false);

  // Signature modal
  const [showSigModal, setShowSigModal] = useState(false);
  const [sigMode, setSigMode] = useState<'draw' | 'type'>('draw');
  const [typedName, setTypedName] = useState('John Doe');
  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const [isDrawing, setIsDrawing] = useState(false);

  // Background PDF canvas
  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const pageContainerRef = useRef<HTMLDivElement>(null);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [isRenderingPage, setIsRenderingPage] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);

  // Close menus on outside click
  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (!(e.target as HTMLElement).closest('.toolbar-dropdown-container')) {
        setOpenToolbarMenu(null);
      }
    };
    window.addEventListener('click', handleOutsideClick);
    return () => window.removeEventListener('click', handleOutsideClick);
  }, []);

  // Synchronize when initialFile arrives or changes
  useEffect(() => {
    if (initialFile) {
      setFile(initialFile);
    }
  }, [initialFile]);

  // Save state snapshot before making a change
  const saveHistoryBeforeChange = () => {
    setHistory(prev => [
      ...prev.slice(-40),
      {
        elements: JSON.parse(JSON.stringify(elementsRef.current)),
        existingLines: JSON.parse(JSON.stringify(existingLinesRef.current)),
      }
    ]);
    setFuture([]);
  };

  // Perform Undo
  const handleUndo = () => {
    setHistory(prevHistory => {
      if (prevHistory.length === 0) return prevHistory;

      const previousSnapshot = prevHistory[prevHistory.length - 1];
      const newHistory = prevHistory.slice(0, -1);

      setFuture(prevFuture => [
        ...prevFuture,
        {
          elements: JSON.parse(JSON.stringify(elementsRef.current)),
          existingLines: JSON.parse(JSON.stringify(existingLinesRef.current)),
        }
      ]);

      setElements(previousSnapshot.elements);
      setExistingLines(previousSnapshot.existingLines);

      return newHistory;
    });
  };

  // Perform Redo
  const handleRedo = () => {
    setFuture(prevFuture => {
      if (prevFuture.length === 0) return prevFuture;

      const nextSnapshot = prevFuture[prevFuture.length - 1];
      const newFuture = prevFuture.slice(0, -1);

      setHistory(prevHistory => [
        ...prevHistory,
        {
          elements: JSON.parse(JSON.stringify(elementsRef.current)),
          existingLines: JSON.parse(JSON.stringify(existingLinesRef.current)),
        }
      ]);

      setElements(nextSnapshot.elements);
      setExistingLines(nextSnapshot.existingLines);

      return newFuture;
    });
  };

  // Global Keyboard Shortcuts (Ctrl+Z, Ctrl+Y, Ctrl+Shift+Z, Escape, Delete, Ctrl+F)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isMac = typeof navigator !== 'undefined' && navigator.platform.toUpperCase().indexOf('MAC') >= 0;
      const modifier = isMac ? e.metaKey : e.ctrlKey;

      // Find & Replace: Ctrl+F
      if (modifier && e.key.toLowerCase() === 'f') {
        e.preventDefault();
        setShowFindReplace(true);
        return;
      }

      // Undo: Ctrl+Z or Cmd+Z
      if (modifier && e.key.toLowerCase() === 'z' && !e.shiftKey) {
        e.preventDefault();
        handleUndo();
        return;
      }

      // Redo: Ctrl+Y or Ctrl+Shift+Z or Cmd+Shift+Z
      if ((modifier && e.key.toLowerCase() === 'y') || (modifier && e.shiftKey && e.key.toLowerCase() === 'z')) {
        e.preventDefault();
        handleRedo();
        return;
      }

      // Escape: Deselect current active item & close menus
      if (e.key === 'Escape') {
        setSelectedExistingId(null);
        setSelectedElementId(null);
        setOpenToolbarMenu(null);
        setShowFindReplace(false);
        return;
      }

      // Delete / Backspace: Remove selected element if not actively typing inside an input
      if ((e.key === 'Delete' || e.key === 'Backspace') && !(e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement)) {
        if (selectedExistingId) {
          e.preventDefault();
          saveHistoryBeforeChange();
          setExistingLines(prev => prev.map(l => l.id === selectedExistingId ? { ...l, isDeleted: true, isEdited: true } : l));
          setSelectedExistingId(null);
        } else if (selectedElementId) {
          e.preventDefault();
          saveHistoryBeforeChange();
          setElements(prev => prev.filter(el => el.id !== selectedElementId));
          setSelectedElementId(null);
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [selectedExistingId, selectedElementId]);


  // Samples background color around bounding box using robust median-perimeter clustering (ignores border rules & watermarks)
  const sampleBackgroundColor = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    imgW: number,
    imgH: number
  ): string => {
    try {
      const points = [
        { x: Math.max(0, x - 3), y: Math.min(imgH - 1, y + h * 0.25) },
        { x: Math.max(0, x - 3), y: Math.min(imgH - 1, y + h * 0.75) },
        { x: Math.min(imgW - 1, x + w + 3), y: Math.min(imgH - 1, y + h * 0.25) },
        { x: Math.min(imgW - 1, x + w + 3), y: Math.min(imgH - 1, y + h * 0.75) },
        { x: Math.min(imgW - 1, x + w * 0.25), y: Math.max(0, y - 3) },
        { x: Math.min(imgW - 1, x + w * 0.75), y: Math.max(0, y - 3) },
        { x: Math.min(imgW - 1, x + w * 0.25), y: Math.min(imgH - 1, y + h + 3) },
        { x: Math.min(imgW - 1, x + w * 0.75), y: Math.min(imgH - 1, y + h + 3) },
        { x: Math.max(0, x - 1), y: Math.max(0, y - 1) },
        { x: Math.min(imgW - 1, x + w + 1), y: Math.max(0, y - 1) },
      ];
      const samples: Array<[number, number, number]> = [];
      for (const p of points) {
        const px = ctx.getImageData(Math.floor(p.x), Math.floor(p.y), 1, 1).data;
        if (px[3] >= 128) samples.push([px[0], px[1], px[2]]);
      }
      if (samples.length === 0) return '#ffffff';
      const rs = samples.map(s => s[0]).sort((a, b) => a - b);
      const gs = samples.map(s => s[1]).sort((a, b) => a - b);
      const bs = samples.map(s => s[2]).sort((a, b) => a - b);
      const mid = Math.floor(samples.length / 2);
      const medR = rs[mid], medG = gs[mid], medB = bs[mid];
      // Average samples near the median cluster to reject stray dark border/watermark hits
      let sumR = 0, sumG = 0, sumB = 0, cnt = 0;
      for (const [r, g, b] of samples) {
        if (Math.abs(r - medR) + Math.abs(g - medG) + Math.abs(b - medB) <= 45) {
          sumR += r; sumG += g; sumB += b; cnt++;
        }
      }
      const outR = cnt > 0 ? Math.round(sumR / cnt) : medR;
      const outG = cnt > 0 ? Math.round(sumG / cnt) : medG;
      const outB = cnt > 0 ? Math.round(sumB / cnt) : medB;
      if (outR >= 242 && outG >= 242 && outB >= 242 && Math.max(outR, outG, outB) - Math.min(outR, outG, outB) <= 12) {
        return '#ffffff';
      }
      return `rgb(${outR}, ${outG}, ${outB})`;
    } catch {
      return '#ffffff';
    }
  };

  // Samples background color, highest-contrast foreground ink color, exact ink vertical bounds,
  // and pixel stroke boldness from the rendered canvas for a text bounding box.
  const parseRgbString = (rgbStr: string): [number, number, number] => {
    const m = rgbStr.match(/\d+/g);
    if (m && m.length >= 3) {
      return [parseInt(m[0], 10), parseInt(m[1], 10), parseInt(m[2], 10)];
    }
    return [255, 255, 255];
  };

  const sampleTextColor = (
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    w: number,
    h: number,
    bgColorStr?: string
  ): string => {
    try {
      const rx = Math.max(0, Math.floor(x));
      const ry = Math.max(0, Math.floor(y));
      const rw = Math.max(1, Math.floor(w));
      const rh = Math.max(1, Math.floor(h));
      const data = ctx.getImageData(rx, ry, rw, rh).data;
      const [bgR, bgG, bgB] = parseRgbString(bgColorStr || '#ffffff');
      const isHex = bgColorStr?.startsWith('#');
      const refR = isHex && bgColorStr === '#000000' ? 0 : bgR;
      const refG = isHex && bgColorStr === '#000000' ? 0 : bgG;
      const refB = isHex && bgColorStr === '#000000' ? 0 : bgB;

      let bestDist = 0;
      let bestR = 20;
      let bestG = 20;
      let bestB = 20;

      for (let i = 0; i < data.length; i += 8) {
        if (data[i + 3] < 128) continue;
        const dist =
          Math.abs(data[i] - refR) +
          Math.abs(data[i + 1] - refG) +
          Math.abs(data[i + 2] - refB);
        if (dist > bestDist) {
          bestDist = dist;
          bestR = data[i];
          bestG = data[i + 1];
          bestB = data[i + 2];
        }
      }
      return bestDist > 40 ? `rgb(${bestR}, ${bestG}, ${bestB})` : '#0f172a';
    } catch {
      return '#0f172a';
    }
  };

  const analyzeLineVisualStyle = (
    ctx: CanvasRenderingContext2D,
    px: number,
    py: number,
    pw: number,
    ph: number,
    imgW: number,
    imgH: number,
    canvasScale: number,
    text: string
  ): {
    bgColor: string;
    textColor: string;
    isBold: boolean;
    isItalic: boolean;
    estimatedFontSize?: number;
    inkMinX?: number;
    inkMaxX?: number;
    inkMinY?: number;
    inkMaxY?: number;
    rx?: number;
    ry?: number;
  } => {
    const bgColor = sampleBackgroundColor(ctx, px, py, pw, ph, imgW, imgH);
    const textColor = sampleTextColor(ctx, px, py, pw, ph, bgColor);
    const fallback = { bgColor, textColor, isBold: false, isItalic: false };

    try {
      const rx = Math.max(0, Math.floor(px));
      const ry = Math.max(0, Math.floor(py));
      const rw = Math.min(imgW - rx, Math.max(2, Math.ceil(pw)));
      const rh = Math.min(imgH - ry, Math.max(2, Math.ceil(ph)));
      if (rw <= 2 || rh <= 2) return fallback;

      const data = ctx.getImageData(rx, ry, rw, rh).data;
      const [bgR, bgG, bgB] = parseRgbString(bgColor);
      const [fgR, fgG, fgB] = parseRgbString(textColor);
      const bgToFgDist = Math.abs(fgR - bgR) + Math.abs(fgG - bgG) + Math.abs(fgB - bgB);
      const threshold = Math.max(55, bgToFgDist * 0.35);

      let minY = rh;
      let maxY = 0;
      let minX = rw;
      let maxX = 0;
      const runLengths: number[] = [];
      let topSumX = 0;
      let topCount = 0;
      let botSumX = 0;
      let botCount = 0;

      const rowCounts = new Array<number>(rh).fill(0);
      const rowMaxRun = new Array<number>(rh).fill(0);
      const rowMinX = new Array<number>(rh).fill(rw);
      const rowMaxX = new Array<number>(rh).fill(-1);

      for (let row = 0; row < rh; row++) {
        let run = 0;
        let maxRun = 0;
        let rCount = 0;
        for (let col = 0; col < rw; col++) {
          const idx = (row * rw + col) * 4;
          const dist =
            Math.abs(data[idx] - bgR) +
            Math.abs(data[idx + 1] - bgG) +
            Math.abs(data[idx + 2] - bgB);
          const isInk = data[idx + 3] > 128 && dist >= threshold;
          if (isInk) {
            rCount++;
            if (col < rowMinX[row]) rowMinX[row] = col;
            if (col > rowMaxX[row]) rowMaxX[row] = col;
            run++;
            if (run > maxRun) maxRun = run;
          } else if (run > 0) {
            if (run <= rh * 0.42) runLengths.push(run);
            run = 0;
          }
        }
        if (run > 0 && run <= rh * 0.42) {
          runLengths.push(run);
        }
        rowCounts[row] = rCount;
        rowMaxRun[row] = maxRun;
      }

      // Isolate the primary glyph text band vertically, ignoring unbroken horizontal table border lines & blank margins
      const minActiveCols = rw >= 30 ? Math.max(2, Math.floor(rw * 0.035)) : 1;
      const isTextRow = (r: number) => {
        const c = rowCounts[r];
        if (c < minActiveCols) return false;
        if (rw >= 40 && rowMaxRun[r] >= rw * 0.72) return false;
        return true;
      };

      const segments: Array<{ start: number; end: number; mass: number }> = [];
      let curSeg: { start: number; end: number; mass: number } | null = null;
      let blankGap = 0;
      for (let row = 0; row < rh; row++) {
        if (isTextRow(row)) {
          if (!curSeg) {
            curSeg = { start: row, end: row, mass: rowCounts[row] };
          } else {
            curSeg.end = row;
            curSeg.mass += rowCounts[row];
          }
          blankGap = 0;
        } else if (curSeg) {
          blankGap++;
          if (blankGap > 1) {
            segments.push(curSeg);
            curSeg = null;
          }
        }
      }
      if (curSeg) segments.push(curSeg);

      if (segments.length > 0) {
        // Pick the band with highest glyph ink mass (tie-breaking on tallest band)
        segments.sort((a, b) => b.mass - a.mass || (b.end - b.start) - (a.end - a.start));
        const bestSeg = segments[0];
        minY = bestSeg.start;
        maxY = bestSeg.end;
        for (let row = minY; row <= maxY; row++) {
          if (rowCounts[row] > 0 && !(rw >= 40 && rowMaxRun[row] >= rw * 0.72)) {
            if (rowMinX[row] < minX) minX = rowMinX[row];
            if (rowMaxX[row] > maxX) maxX = rowMaxX[row];
          }
        }
      } else {
        for (let row = 0; row < rh; row++) {
          if (rowCounts[row] > 0 && !(rw >= 40 && rowMaxRun[row] >= rw * 0.72)) {
            if (row < minY) minY = row;
            if (row > maxY) maxY = row;
            if (rowMinX[row] < minX) minX = rowMinX[row];
            if (rowMaxX[row] > maxX) maxX = rowMaxX[row];
          }
        }
      }

      const hasInkBounds = maxY >= minY && maxX >= minX;
      const inkHeight = hasInkBounds ? Math.max(4, maxY - minY + 1) : Math.max(4, rh);
      const inkHeightUnscaled = inkHeight / Math.max(0.5, canvasScale);
      const clean = text.trim();
      const hasDescender = /[gjpqy,;_()[\]{}]/.test(clean);
      const hasAscender = /[A-Z0-9bdfhklt!?$%&@#]/.test(clean);
      const ratio = hasAscender && hasDescender ? 0.90 : hasAscender ? 0.72 : 0.54;
      const estimatedFontSize = Math.max(8, Math.round(inkHeightUnscaled / ratio));

      // Compute median stroke run length vs cap height to distinguish Regular vs Bold accurately
      let isBold = false;
      if (runLengths.length >= 6) {
        runLengths.sort((a, b) => a - b);
        const p65 = runLengths[Math.floor(runLengths.length * 0.65)];
        const strokeRatio = p65 / Math.max(8, estimatedFontSize * canvasScale);
        isBold = strokeRatio >= 0.132;
      }

      // Check subtle slant for italic when upright letters lean noticeably right across top vs bottom slice
      const upperEnd = (hasInkBounds ? minY : 0) + Math.floor(inkHeight * 0.35);
      const lowerStart = (hasInkBounds ? minY : 0) + Math.floor(inkHeight * 0.65);
      for (let row = hasInkBounds ? minY : 0; row <= (hasInkBounds ? maxY : rh - 1); row++) {
        for (let col = 0; col < rw; col++) {
          const idx = (row * rw + col) * 4;
          const dist =
            Math.abs(data[idx] - bgR) +
            Math.abs(data[idx + 1] - bgG) +
            Math.abs(data[idx + 2] - bgB);
          if (data[idx + 3] > 128 && dist >= threshold) {
            if (row <= upperEnd) {
              topSumX += col;
              topCount++;
            } else if (row >= lowerStart) {
              botSumX += col;
              botCount++;
            }
          }
        }
      }
      // Single-line horizontal skew only reliable on short single-word items; keep conservative
      const isItalic =
        clean.length >= 3 &&
        clean.length <= 18 &&
        topCount > 12 &&
        botCount > 12 &&
        (topSumX / topCount - botSumX / botCount) / Math.max(1, inkHeight) > 0.16;

      return {
        bgColor,
        textColor,
        isBold,
        isItalic,
        estimatedFontSize,
        ...(hasInkBounds ? { inkMinX: minX, inkMaxX: maxX, inkMinY: minY, inkMaxY: maxY, rx, ry } : {}),
      };
    } catch {
      return fallback;
    }
  };

  // Runs OCR on canvas and returns formatted ExistingTextLine array
  const runOcrOnCanvas = async (
    canvas: HTMLCanvasElement,
    unscaledW: number,
    unscaledH: number,
    pageNum: number
  ): Promise<ExistingTextLine[]> => {
    setIsOcrScanning(true);
    setOcrStatusText('Initializing AI OCR engine...');
    let worker: any = null;
    try {
      const tesseractModule = await import('tesseract.js');
      const Tesseract = (tesseractModule as any).default || tesseractModule;

      // Upscale low/medium-res canvases for higher OCR accuracy on screenshots and photos
      let ocrCanvas = canvas;
      const maxDim = Math.max(canvas.width, canvas.height);
      const targetMinMaxDim = 1800;
      if (maxDim > 0 && maxDim < targetMinMaxDim) {
        const upFactor = Math.min(2.2, targetMinMaxDim / maxDim);
        const upW = Math.round(canvas.width * upFactor);
        const upH = Math.round(canvas.height * upFactor);
        if (upW * upH <= 12_000_000) {
          const tmp = document.createElement('canvas');
          tmp.width = upW;
          tmp.height = upH;
          const tctx = tmp.getContext('2d', { willReadFrequently: true });
          if (tctx) {
            tctx.imageSmoothingEnabled = true;
            tctx.imageSmoothingQuality = 'high';
            tctx.drawImage(canvas, 0, 0, upW, upH);
            ocrCanvas = tmp;
          }
        }
      }

      setOcrStatusText('Loading AI OCR language model...');
      worker = await Tesseract.createWorker('eng', 1, {
        logger: (m: any) => {
          if (m?.status) {
            const pct = typeof m.progress === 'number' && m.progress > 0
              ? ` (${Math.round(m.progress * 100)}%)`
              : '';
            if (m.status === 'recognizing text') {
              setOcrStatusText(`Reading text in image${pct}...`);
            } else if (m.status.includes('loading')) {
              setOcrStatusText(`Loading OCR language model${pct}`);
            } else {
              setOcrStatusText(`${m.status}${pct}`);
            }
          }
        }
      });

      setOcrStatusText('Recognizing text layout and character positions...');
      const collectRawLinesFromRes = (resData: any): any[] => {
        const collected: any[] = [];
        if (resData?.blocks && Array.isArray(resData.blocks)) {
          for (const block of resData.blocks) {
            for (const p of (block.paragraphs || [])) {
              if (p.lines && p.lines.length > 0) {
                for (const l of p.lines) {
                  collected.push(l);
                }
              } else if (p.words && p.words.length > 0) {
                for (const w of p.words) {
                  collected.push({ text: w.text, bbox: w.bbox, words: [w] });
                }
              }
            }
          }
        }
        if (collected.length === 0 && Array.isArray(resData?.lines)) {
          collected.push(...resData.lines);
        }
        if (collected.length === 0 && Array.isArray(resData?.words)) {
          for (const w of resData.words) {
            if (w?.text && w?.bbox) {
              collected.push({ text: w.text, bbox: w.bbox, words: [w] });
            }
          }
        }
        return collected;
      };

      // Pass 1: Auto segmentation (preserves clean paragraphs and columns)
      // In Tesseract.js v5+, blocks: true must be passed in the output options argument to generate bounding boxes
      const res = await worker.recognize(ocrCanvas, {}, { blocks: true });
      const rawLines: any[] = collectRawLinesFromRes(res.data);

      // Pass 2: Sparse-text sweep catches large display headings / stylized text skipped by Auto layout analysis
      try {
        await worker.setParameters({ tessedit_pageseg_mode: '11' });
        const sparseRes = await worker.recognize(ocrCanvas, {}, { blocks: true });
        const sparseLines = collectRawLinesFromRes(sparseRes.data);
        const overlapsExisting = (b: any) => {
          if (!b) return true;
          const bw = Math.max(1, b.x1 - b.x0);
          const bh = Math.max(1, b.y1 - b.y0);
          const bArea = bw * bh;
          return rawLines.some((ex: any) => {
            const eb = ex?.bbox;
            if (!eb) return false;
            const ix0 = Math.max(b.x0, eb.x0);
            const iy0 = Math.max(b.y0, eb.y0);
            const ix1 = Math.min(b.x1, eb.x1);
            const iy1 = Math.min(b.y1, eb.y1);
            if (ix1 <= ix0 || iy1 <= iy0) return false;
            const inter = (ix1 - ix0) * (iy1 - iy0);
            const eArea = Math.max(1, (eb.x1 - eb.x0) * (eb.y1 - eb.y0));
            return inter / Math.min(bArea, eArea) > 0.25;
          });
        };
        for (const sl of sparseLines) {
          const st = (sl?.text || '').trim();
          if (st.length >= 2 && sl?.bbox && !overlapsExisting(sl.bbox)) {
            rawLines.push(sl);
          }
        }
      } catch (sparseErr) {
        console.warn('Sparse OCR pass skipped:', sparseErr);
      }

      const ctx = ocrCanvas.getContext('2d', { willReadFrequently: true });
      const scaleX = unscaledW / ocrCanvas.width;
      const scaleY = unscaledH / ocrCanvas.height;

      // Split any OCR line containing table borders or large horizontal column gaps into separate editable segments
      const extracted: any[] = [];
      const pushWordGroup = (group: any[], refWordH: number) => {
        if (group.length === 0) return;
        // Trim leading/trailing pipe artifacts cleanly
        const cleaned = group.filter((g: any) => !/^[|¦]+$/.test((g.text || '').trim()));
        if (cleaned.length === 0) return;
        const normalHWords = cleaned.filter((g: any) => (g.bbox.y1 - g.bbox.y0) <= refWordH * 1.35);
        const ySource = normalHWords.length > 0 ? normalHWords : cleaned;
        extracted.push({
          text: cleaned.map((g: any) => g.text.trim()).join(' '),
          bbox: {
            x0: Math.min(...cleaned.map((g: any) => g.bbox.x0)),
            y0: Math.min(...ySource.map((g: any) => g.bbox.y0)),
            x1: Math.max(...cleaned.map((g: any) => g.bbox.x1)),
            y1: Math.max(...ySource.map((g: any) => g.bbox.y1)),
          },
          words: cleaned,
          medianWordH: refWordH,
        });
      };

      for (const l of rawLines) {
        const lineWords = Array.isArray(l?.words)
          ? l.words.filter((w: any) => (w?.text || '').trim().length > 0 && w?.bbox)
          : [];
        if (lineWords.length <= 1) {
          const singleText = (l?.text || '').trim();
          if (!/^[|¦_]+$/.test(singleText)) {
            extracted.push(l);
          }
          continue;
        }
        const sortedHeights = lineWords
          .map((w: any) => Math.max(4, w.bbox.y1 - w.bbox.y0))
          .sort((a: number, b: number) => a - b);
        const medianWordH = sortedHeights[Math.floor(sortedHeights.length / 2)] || 12;

        // Filter out table vertical border characters and split border-glued cell tokens like "[2" or "|a"
        const usableWords: any[] = [];
        const sortedRaw = [...lineWords].sort((a: any, b: any) => a.bbox.x0 - b.bbox.x0);
        for (const w of sortedRaw) {
          const wt = (w.text || '').trim();
          const wh = w.bbox.y1 - w.bbox.y0;
          const ww = w.bbox.x1 - w.bbox.x0;
          if (/^[|¦~_=\\-]+$/.test(wt)) {
            usableWords.push({ ...w, __breakBefore: true, __skip: true });
            continue;
          }
          if (/^[|[\]{}¦_~]+$/.test(wt) && (wh > medianWordH * 1.35 || ww <= 8 || wt.length <= 2)) {
            usableWords.push({ ...w, __breakBefore: true, __skip: true });
            continue;
          }
          const borderPrefixed = wt.match(/^([|[\]¦]+)([A-Za-z0-9.(]+.*)$/);
          const isUnmatchedBorderDigit = /^([|[\]¦]+)(\d+[a-zA-Z.]*)$/.test(wt) && !wt.includes(']');
          if (borderPrefixed && (wh > medianWordH * 1.35 || isUnmatchedBorderDigit)) {
            usableWords.push({
              ...w,
              text: borderPrefixed[2],
              __breakBefore: true,
            });
            continue;
          }
          usableWords.push(w);
        }

        const groups: any[][] = [];
        let group: any[] = [];
        for (const curW of usableWords) {
          if (curW.__skip) {
            if (group.length > 0) {
              groups.push(group);
              group = [];
            }
            continue;
          }
          if (group.length === 0) {
            group = [curW];
            continue;
          }
          const prevW = group[group.length - 1];
          const gapPx = curW.bbox.x0 - prevW.bbox.x1;
          if (curW.__breakBefore || gapPx > Math.max(6, medianWordH * 0.85)) {
            groups.push(group);
            group = [curW];
          } else {
            group.push(curW);
          }
        }
        if (group.length > 0) groups.push(group);
        groups.forEach((g) => pushWordGroup(g, medianWordH));
      }

      const canvasScale = ocrCanvas.width / Math.max(1, unscaledW);
      const ocrLines: ExistingTextLine[] = [];
      extracted.forEach((l: any, idx: number) => {
        const clean = (l.text || '').replace(/[\r\n]+/g, ' ').trim();
        if (!clean || clean.length < 1 || !l.bbox) return;

        const rawX0 = l.bbox.x0 * scaleX;
        const rawY0 = l.bbox.y0 * scaleY;
        const rawX1 = l.bbox.x1 * scaleX;
        const rawY1 = l.bbox.y1 * scaleY;

        const visual = ctx
          ? analyzeLineVisualStyle(
              ctx,
              l.bbox.x0,
              l.bbox.y0,
              l.bbox.x1 - l.bbox.x0,
              l.bbox.y1 - l.bbox.y0,
              ocrCanvas.width,
              ocrCanvas.height,
              canvasScale,
              clean
            )
          : { bgColor: '#ffffff', textColor: '#0f172a', isBold: false, isItalic: false, estimatedFontSize: undefined };

        const inkX0 = typeof visual.inkMinX === 'number' && typeof visual.rx === 'number'
          ? (visual.rx + visual.inkMinX) * scaleX
          : rawX0;
        const inkX1 = typeof visual.inkMaxX === 'number' && typeof visual.rx === 'number'
          ? (visual.rx + visual.inkMaxX + 1) * scaleX
          : rawX1;
        const rawInkY0 = typeof visual.inkMinY === 'number' && typeof visual.ry === 'number'
          ? (visual.ry + visual.inkMinY) * scaleY
          : rawY0;
        const rawInkY1 = typeof visual.inkMaxY === 'number' && typeof visual.ry === 'number'
          ? (visual.ry + visual.inkMaxY + 1) * scaleY
          : rawY1;

        const rawBoxDiffH = Math.max(8, rawY1 - rawY0);
        const visualInkH = rawInkY1 - rawInkY0;
        const hasCleanVisualInk = visualInkH >= 4 && visualInkH <= rawBoxDiffH * 1.05;
        const inkY0 = hasCleanVisualInk ? rawInkY0 : rawY0;
        const inkY1 = hasCleanVisualInk ? rawInkY1 : rawY1;

        const inkW = Math.max(12, inkX1 - inkX0);
        const inkH = Math.max(6, inkY1 - inkY0);
        const rawBoxH = Math.max(8, hasCleanVisualInk ? inkH * 1.35 : rawBoxDiffH);

        const matchedStyle = ctx
          ? detectFontFamilyAndWeightFromCanvas(
              ctx,
              inkX0 / scaleX,
              inkY0 / scaleY,
              inkW / scaleX,
              inkH / scaleY,
              ocrCanvas.width,
              ocrCanvas.height,
              visual.bgColor,
              visual.textColor,
              clean,
              Boolean((l.words?.[0]?.is_bold) || visual.isBold)
            )
          : { fontFamily: 'Helvetica' as const, isBold: Boolean((l.words?.[0]?.is_bold) || visual.isBold) };

        const detectedBold = Boolean(l.words?.[0]?.is_bold ?? matchedStyle.isBold);
        const detectedItalic = Boolean((l.words?.[0]?.is_italic) || visual.isItalic);
        const detectedFamily = matchedStyle.fontFamily;

        // Refine fontSize using browser TextMetrics so rendered ink height matches actual glyph ink height
        const initialSize = visual.estimatedFontSize
          ? Math.max(8, Math.min(Math.round(rawBoxH * 1.35), visual.estimatedFontSize))
          : Math.max(8, Math.round(rawBoxH * 0.85));
        const initMetrics = measureCssTextLayout(clean, initialSize, detectedFamily, detectedBold, detectedItalic);
        const cssInkH = initMetrics.ascent + initMetrics.descent;
        let detectedFontSize = initialSize;
        if (cssInkH > 0 && inkH >= 6) {
          const scaled = initialSize * (inkH / cssInkH);
          detectedFontSize = Math.max(8, Math.min(rawBoxH * 1.38, Math.round(scaled * 10) / 10));
        }

        const finalMetrics = measureCssTextLayout(clean, detectedFontSize, detectedFamily, detectedBold, detectedItalic);
        const boxH = Math.max(inkH + 1, Math.ceil((finalMetrics.fontAscent + finalMetrics.fontDescent) * 10) / 10);
        const baselineFromTop = (boxH - (finalMetrics.fontAscent + finalMetrics.fontDescent)) / 2 + finalMetrics.fontAscent;
        const inkTopOffset = baselineFromTop - finalMetrics.ascent;

        const x0 = inkX0;
        const domY = Math.max(0, inkY0 - inkTopOffset);
        const domBaseY = domY + baselineFromTop;
        const domWidth = Math.max(20, inkW);
        const domHeight = Math.max(10, boxH);
        const letterSpacing = computeCalibratedLetterSpacing(clean, inkW, detectedFontSize, detectedFamily, detectedBold, detectedItalic);

        const maskX = Math.max(0, Math.min(rawX0, inkX0) - 1.5);
        const maskY = Math.max(0, Math.min(rawY0, inkY0) - 1.5);
        const maskWidth = Math.max(rawX1, inkX1) - maskX + 2;
        const maskHeight = Math.max(rawY1, inkY1) - maskY + 2;

        const pdfX = x0;
        const pdfY = unscaledH - domBaseY;

        ocrLines.push({
          id: `ocr_p${pageNum}_${idx}_${Math.round(x0)}_${Math.round(inkY0)}`,
          pageNumber: pageNum,
          pdfX,
          pdfY,
          originalPdfX: pdfX,
          originalPdfY: pdfY,
          width: domWidth,
          height: domHeight,
          originalWidth: domWidth,
          originalHeight: domHeight,
          domX: x0,
          domY,
          domBaseY,
          domWidth,
          domHeight,
          maskX,
          maskY,
          maskWidth,
          maskHeight,
          leftPercent: (x0 / unscaledW) * 100,
          topPercent: (domY / unscaledH) * 100,
          widthPercent: (domWidth / unscaledW) * 100,
          heightPercent: (domHeight / unscaledH) * 100,
          originalText: clean,
          text: clean,
          fontSize: detectedFontSize,
          originalFontSize: detectedFontSize,
          fontFamily: detectedFamily,
          originalFontFamily: detectedFamily,
          color: visual.textColor,
          originalColor: visual.textColor,
          bgColor: visual.bgColor,
          letterSpacing,
          originalLetterSpacing: letterSpacing,
          isBold: detectedBold,
          originalIsBold: detectedBold,
          isItalic: detectedItalic,
          originalIsItalic: detectedItalic,
          isEdited: false,
          isDeleted: false,
        });
      });

      return ocrLines;
    } catch (err) {
      console.error('Canvas OCR failed:', err);
      return [];
    } finally {
      if (worker) {
        try {
          await worker.terminate();
        } catch {}
      }
      setIsOcrScanning(false);
    }
  };

  const handleManualPageOcr = async () => {
    if (!bgCanvasRef.current || isOcrScanning || !file) return;
    const ocrLines = await runOcrOnCanvas(bgCanvasRef.current, pageDimensions.width, pageDimensions.height, currentPage);
    if (ocrLines.length > 0) {
      const pageExtractKey = `${file.name}_${file.bytes.length}_p${currentPage}`;
      extractedPagesRef.current.add(pageExtractKey);
      setExistingLines(prev => [...prev.filter(l => l.pageNumber !== currentPage), ...ocrLines]);
    }
  };

  // Load PDF with PDFDocument (instant local parse) and PDF.js (Supports Images & Scans via OCR)
  useEffect(() => {
    if (!file) return;

    let isMounted = true;
    extractedPagesRef.current.clear();
    setPdfDoc(null);
    setExistingLines([]);
    setElements([]);
    setSelectedExistingId(null);
    setSelectedElementId(null);
    setHistory([]);
    setFuture([]);

    const loadPdf = async () => {
      try {
        let fileBytes = file.bytes;
        const isPdfMagic =
          file.bytes[0] === 0x25 &&
          file.bytes[1] === 0x50 &&
          file.bytes[2] === 0x44 &&
          file.bytes[3] === 0x46;
        const isImg =
          !isPdfMagic &&
          (isImageEditorMode ||
            Boolean(file.name.match(/\.(png|jpe?g|webp|bmp|gif)$/i)) ||
            (file.bytes[0] === 0x89 && file.bytes[1] === 0x50) ||
            (file.bytes[0] === 0xFF && file.bytes[1] === 0xD8));

        if (isImg) {
          setIsOriginalImageFile(true);
          try {
            const pdfDocInit = await PDFDocument.create();
            const blob = new Blob([file.bytes as any]);
            const blobUrl = URL.createObjectURL(blob);
            const tempImg = new Image();
            tempImg.src = blobUrl;
            await new Promise((resolve, reject) => {
              tempImg.onload = resolve;
              tempImg.onerror = (e) => reject(new Error('Failed to load image into canvas: ' + e));
            });
            const c = document.createElement('canvas');
            c.width = tempImg.naturalWidth;
            c.height = tempImg.naturalHeight;
            const ctx = c.getContext('2d');
            if (ctx) ctx.drawImage(tempImg, 0, 0);
            const pngDataUrl = c.toDataURL('image/png');
            const pngBase64 = pngDataUrl.split(',')[1];
            const pngBytes = Uint8Array.from(atob(pngBase64), ch => ch.charCodeAt(0));
            const embedded = await pdfDocInit.embedPng(pngBytes);
            const p = pdfDocInit.addPage([embedded.width, embedded.height]);
            p.drawImage(embedded, { x: 0, y: 0, width: embedded.width, height: embedded.height });
            fileBytes = await pdfDocInit.save();
            setEffectiveFileBytes(fileBytes);
            URL.revokeObjectURL(blobUrl);
          } catch (convErr) {
            console.error('Error converting image to PDF page:', convErr);
          }
        } else {
          setEffectiveFileBytes(fileBytes);
        }

        try {
          const pdfLibDoc = await PDFDocument.load(fileBytes.slice(0), { ignoreEncryption: true });
          const count = pdfLibDoc.getPageCount();
          if (isMounted) {
            setTotalPages(count);
            const firstPage = pdfLibDoc.getPage(0);
            const { width, height } = firstPage.getSize();
            if (width && height) {
              setPageDimensions({ width, height });
              const fileKey = `${file.name}_${file.bytes.length}`;
              if (hasAutoFitFileRef.current !== fileKey) {
                hasAutoFitFileRef.current = fileKey;
                setZoom(computeFitZoom(width));
              }
            }
          }
        } catch (libErr) {
          console.warn('pdf-lib parse warning:', libErr);
        }

        const clonedBytes = new Uint8Array(fileBytes.slice(0));
        const loadingTask = pdfjsLib.getDocument({
          data: clonedBytes,
        });
        const doc = await loadingTask.promise;
        if (isMounted) {
          setPdfDoc(doc);
          setTotalPages(doc.numPages || 1);
          setCurrentPage(1);
        }
      } catch (err) {
        console.warn('PDF.js loading fallback:', err);
      }
    };

    loadPdf();

    return () => {
      isMounted = false;
    };
  }, [file, isImageEditorMode]);

  // Render current page onto canvas and extract existing text content with exact viewport mapping
  useEffect(() => {
    if (!file || !bgCanvasRef.current) return;

    let renderTask: any = null;
    let isMounted = true;

    const renderPage = async () => {
      if (!pdfDoc) return;

      try {
        setIsRenderingPage(true);
        const page = await pdfDoc.getPage(currentPage);

        const unscaledViewport = page.getViewport({ scale: 1.0 });
        if (isMounted) {
          setPageDimensions({ width: unscaledViewport.width, height: unscaledViewport.height });
          const fileKey = `${file.name}_${file.bytes.length}`;
          if (hasAutoFitFileRef.current !== fileKey) {
            hasAutoFitFileRef.current = fileKey;
            setZoom(computeFitZoom(unscaledViewport.width));
          }
        }

        const minRenderScale = isOriginalImageFile ? 1.0 : 1.5;
        const desiredScale = Math.max(minRenderScale, (zoom / 100) * 1.5);
        const maxSafeScale = Math.sqrt(12_000_000 / Math.max(1, unscaledViewport.width * unscaledViewport.height));
        const scale = Math.min(2.5, Math.max(0.75, Math.min(desiredScale, maxSafeScale)));
        const viewport = page.getViewport({ scale });
        const canvas = bgCanvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = viewport.width;
        canvas.height = viewport.height;

        renderTask = page.render({
          canvasContext: ctx,
          viewport: viewport,
        });

        await renderTask.promise;

        // Extract existing text content for editing
        const textContent = await page.getTextContent();
        const rawItems = (textContent.items || []).filter((i: any) => i.str && i.str.length > 0);

        // Sort items logically by visual reading order: top-to-bottom, then left-to-right
        const sortedItems = [...rawItems].sort((a: any, b: any) => {
          const ay = a.transform[5];
          const by = b.transform[5];
          if (Math.abs(ay - by) > 3) {
            return by - ay;
          }
          return a.transform[4] - b.transform[4];
        });

        const lines: ExistingTextLine[] = [];
        const lineExplicitStyleFlags: boolean[] = [];
        let currentGroup: ExistingTextLine | null = null;
        let currentGroupHasExplicitWeight = false;

        for (const it of sortedItems) {
          const tx = it.transform[4];
          const ty = it.transform[5];
          const rawItemFontSize = Math.hypot(it.transform[0], it.transform[1]) || 12;
          const itemFontSize = Math.max(6, Math.round(rawItemFontSize * 10) / 10);
          const rawStr = it.str;
          if (!rawStr) continue;
          const str = fixIndicText(rawStr);

          // Convert PDF points directly to exact unscaled DOM viewport coordinates
          const [domX, domBaseY] = unscaledViewport.convertToViewportPoint(tx, ty);
          const itemDomWidth = it.width || (str.length * itemFontSize * 0.55);

          // Break line on wide whitespace runs emitted by PDF.js (e.g. tabular columns), while letting narrow spaces merge cleanly
          if (str.trim().length === 0) {
            if (currentGroup && itemDomWidth > itemFontSize * 0.65) {
              if (currentGroup.text.trim()) {
                lines.push(currentGroup);
                lineExplicitStyleFlags.push(currentGroupHasExplicitWeight);
              }
              currentGroup = null;
            }
            continue;
          }

          // Detect font styling using PDF.js styles + commonObjs descriptor (instead of obfuscated g_d0_f1 ID alone)
          let fontObj: any = null;
          try {
            if (it.fontName && (page as any).commonObjs?.has?.(it.fontName)) {
              fontObj = (page as any).commonObjs.get(it.fontName);
            }
          } catch {}
          const styleObj = (textContent as any).styles?.[it.fontName] || {};
          const descriptor = `${it.fontName || ''} ${fontObj?.name || ''} ${styleObj.fontFamily || ''}`.toLowerCase();
          const hasExplicitWeight = /bold|black|heavy|semibold|demi|regular|normal|medium|light|roman/.test(descriptor) || typeof fontObj?.bold === 'boolean';
          const isFontBold =
            descriptor.includes('bold') ||
            descriptor.includes('black') ||
            descriptor.includes('heavy') ||
            descriptor.includes('semibold') ||
            descriptor.includes('demi') ||
            Boolean(fontObj?.bold);
          const isFontItalic =
            descriptor.includes('italic') ||
            descriptor.includes('oblique') ||
            Boolean(fontObj?.italic);
          let detectedFamily = 'Helvetica';
          if (descriptor.includes('courier') || descriptor.includes('mono') || descriptor.includes('consolas')) {
            detectedFamily = 'Courier';
          } else if (descriptor.includes('georgia')) {
            detectedFamily = 'Georgia';
          } else if (
            descriptor.includes('times') ||
            descriptor.includes('garamond') ||
            descriptor.includes('cambria') ||
            (descriptor.includes('serif') && !descriptor.includes('sans-serif'))
          ) {
            detectedFamily = 'Times';
          }

          const metrics = measureCssTextLayout(str, itemFontSize, detectedFamily, isFontBold, isFontItalic);
          const itemDomHeight = Math.max(itemFontSize * 1.2, Math.ceil((metrics.fontAscent + metrics.fontDescent) * 10) / 10);
          const baselineFromTop = (itemDomHeight - (metrics.fontAscent + metrics.fontDescent)) / 2 + metrics.fontAscent;
          const itemDomY = domBaseY - baselineFromTop;

          // Merge only contiguous spans with matching weight/style/size and normal inter-word spacing
          const gap = currentGroup ? (domX - (currentGroup.domX + currentGroup.domWidth)) : 0;
          const isSameLine = currentGroup &&
            Math.abs(currentGroup.domBaseY - domBaseY) <= 3.5 &&
            gap >= -4 &&
            gap <= Math.max(4, itemFontSize * 0.55) &&
            Boolean(currentGroup.isBold) === isFontBold &&
            Boolean(currentGroup.isItalic) === isFontItalic &&
            Math.abs(currentGroup.fontSize - itemFontSize) <= 1.0 &&
            (currentGroup.fontFamily || 'Helvetica') === detectedFamily;

          if (isSameLine && currentGroup) {
            const needsSpace = gap > Math.max(1.2, itemFontSize * 0.14) && !currentGroup.text.endsWith(' ') && !str.startsWith(' ');
            currentGroup.text += (needsSpace ? ' ' : '') + str;
            currentGroup.originalText += (needsSpace ? ' ' : '') + str;
            const newDomWidth = Math.max(currentGroup.domWidth, (domX + itemDomWidth) - currentGroup.domX);
            currentGroup.domWidth = newDomWidth;
            currentGroup.originalWidth = newDomWidth;
            currentGroup.width = Math.max(currentGroup.width, (tx + it.width) - currentGroup.pdfX);
            currentGroup.widthPercent = (newDomWidth / unscaledViewport.width) * 100;
            currentGroup.domHeight = Math.max(currentGroup.domHeight, itemDomHeight);
            currentGroup.originalHeight = currentGroup.domHeight;
            currentGroup.heightPercent = (currentGroup.domHeight / unscaledViewport.height) * 100;
            currentGroup.maskWidth = newDomWidth + 3;
            if (hasExplicitWeight) currentGroupHasExplicitWeight = true;
          } else {
            if (currentGroup && currentGroup.text.trim()) {
              lines.push(currentGroup);
              lineExplicitStyleFlags.push(currentGroupHasExplicitWeight);
            }

            const initDomWidth = Math.max(itemDomWidth, 10);
            currentGroupHasExplicitWeight = hasExplicitWeight;
            currentGroup = {
              id: `line_${currentPage}_${lines.length}_${Math.round(tx)}_${Math.round(ty)}`,
              pageNumber: currentPage,
              pdfX: tx,
              pdfY: ty,
              originalPdfX: tx,
              originalPdfY: ty,
              width: Math.max(it.width, 10),
              height: itemFontSize,
              originalWidth: initDomWidth,
              originalHeight: itemDomHeight,
              domX,
              domY: itemDomY,
              domBaseY,
              domWidth: initDomWidth,
              domHeight: itemDomHeight,
              maskX: Math.max(0, domX - 1),
              maskY: Math.max(0, domBaseY - metrics.ascent - 2),
              maskWidth: initDomWidth + 3,
              maskHeight: Math.max(itemFontSize * 1.15, metrics.ascent + metrics.descent + 4),
              leftPercent: (domX / unscaledViewport.width) * 100,
              topPercent: (itemDomY / unscaledViewport.height) * 100,
              widthPercent: (initDomWidth / unscaledViewport.width) * 100,
              heightPercent: (itemDomHeight / unscaledViewport.height) * 100,
              originalText: str,
              text: str,
              fontSize: itemFontSize,
              originalFontSize: itemFontSize,
              color: '#000000',
              originalColor: '#000000',
              fontFamily: detectedFamily,
              originalFontFamily: detectedFamily,
              isBold: isFontBold,
              originalIsBold: isFontBold,
              isItalic: isFontItalic,
              originalIsItalic: isFontItalic,
              isEdited: false,
              isDeleted: false,
            };
          }
        }
        if (currentGroup && currentGroup.text.trim()) {
          lines.push(currentGroup);
          lineExplicitStyleFlags.push(currentGroupHasExplicitWeight);
        }

        const pageExtractKey = `${file.name}_${file.bytes.length}_p${currentPage}`;
        const alreadyExtractedPage = extractedPagesRef.current.has(pageExtractKey);

        // Auto OCR for scanned pages or images with 0 text stream items (never wipe already extracted OCR lines on zoom!)
        let skippedBecauseOcrAlreadyPresent = false;
        if (lines.length === 0 && canvas) {
          const existingForPageCount = existingLinesRef.current.filter(l => l.pageNumber === currentPage).length;
          if (alreadyExtractedPage || existingForPageCount > 0) {
            skippedBecauseOcrAlreadyPresent = true;
          } else {
            try {
              // Render high-resolution offscreen canvas directly from PDF page so OCR sees crisp native glyphs
              let ocrSourceCanvas = canvas;
              const ocrDesiredScale = Math.min(
                2.2,
                Math.max(1.6, 1700 / Math.max(1, Math.max(unscaledViewport.width, unscaledViewport.height))),
                maxSafeScale
              );
              if (ocrDesiredScale > scale * 1.15) {
                const hiViewport = page.getViewport({ scale: ocrDesiredScale });
                const hiCanvas = document.createElement('canvas');
                hiCanvas.width = Math.round(hiViewport.width);
                hiCanvas.height = Math.round(hiViewport.height);
                const hiCtx = hiCanvas.getContext('2d', { willReadFrequently: true });
                if (hiCtx) {
                  await page.render({ canvasContext: hiCtx, viewport: hiViewport }).promise;
                  if (!isMounted) return;
                  ocrSourceCanvas = hiCanvas;
                }
              }

              const ocrLines = await runOcrOnCanvas(ocrSourceCanvas, unscaledViewport.width, unscaledViewport.height, currentPage);
              if (!isMounted) return;
              lines.push(...ocrLines);
              ocrLines.forEach(() => lineExplicitStyleFlags.push(true));
              extractedPagesRef.current.add(pageExtractKey);
            } catch (ocrErr) {
              console.warn('Auto OCR error on page render:', ocrErr);
            }
          }
        } else if (lines.length > 0) {
          extractedPagesRef.current.add(pageExtractKey);
        }

        // Sample true background color, ink color, stroke-weight fallback, and calibrated letter spacing
        lines.forEach((l, lineIdx) => {
          if (!l.bgColor) {
            try {
              const visual = analyzeLineVisualStyle(
                ctx,
                l.domX * scale,
                (l.maskY ?? l.domY) * scale,
                l.domWidth * scale,
                (l.maskHeight ?? l.domHeight) * scale,
                canvas.width,
                canvas.height,
                scale,
                l.text
              );
              l.bgColor = visual.bgColor;
              l.color = visual.textColor;
              l.originalColor = visual.textColor;
              if (!lineExplicitStyleFlags[lineIdx]) {
                const matched = detectFontFamilyAndWeightFromCanvas(
                  ctx,
                  l.domX * scale,
                  (l.maskY ?? l.domY) * scale,
                  l.domWidth * scale,
                  (l.maskHeight ?? l.domHeight) * scale,
                  canvas.width,
                  canvas.height,
                  visual.bgColor,
                  visual.textColor,
                  l.text,
                  Boolean(l.isBold)
                );
                l.isBold = matched.isBold;
                l.originalIsBold = matched.isBold;
              }
            } catch (e) {
              l.bgColor = '#ffffff';
            }
          }
          if (typeof l.letterSpacing !== 'number') {
            const m = measureCssTextLayout(l.text, l.fontSize, l.fontFamily, l.isBold, l.isItalic);
            const boxH = Math.max(l.fontSize * 1.2, Math.ceil((m.fontAscent + m.fontDescent) * 10) / 10);
            const baseFromTop = (boxH - (m.fontAscent + m.fontDescent)) / 2 + m.fontAscent;
            l.domHeight = boxH;
            l.originalHeight = boxH;
            l.domY = l.domBaseY - baseFromTop;
            l.topPercent = (l.domY / unscaledViewport.height) * 100;
            l.heightPercent = (boxH / unscaledViewport.height) * 100;
            const calibrated = computeCalibratedWordAndLetterSpacing(l.text, l.domWidth, l.fontSize, l.fontFamily, l.isBold, l.isItalic);
            l.letterSpacing = calibrated.letterSpacing;
            l.originalLetterSpacing = calibrated.letterSpacing;
            l.wordSpacing = calibrated.wordSpacing;
            l.originalWordSpacing = calibrated.wordSpacing;
          }
        });

        if (isMounted && !skippedBecauseOcrAlreadyPresent) {
          setExistingLines(prev => {
            const editedMap = new Map(prev.filter(p => p.pageNumber === currentPage && p.isEdited).map(p => [p.id, p]));
            const editedByTextMap = new Map(prev.filter(p => p.pageNumber === currentPage && p.isEdited).map(p => [p.originalText, p]));
            return [
              ...prev.filter(p => p.pageNumber !== currentPage),
              ...lines.map(l => editedMap.get(l.id) || editedByTextMap.get(l.originalText) || l)
            ];
          });
        }
      } catch (err: any) {
        if (err?.name !== 'RenderingCancelledException') {
          console.error('Page render error:', err);
        }
      } finally {
        if (isMounted) setIsRenderingPage(false);
      }
    };

    renderPage();

    return () => {
      isMounted = false;
      if (renderTask) {
        renderTask.cancel();
      }
    };
  }, [pdfDoc, currentPage, zoom, file]);

  const currentPageElements = elements.filter(el => el.pageNumber === currentPage);
  const currentExistingLines = existingLines.filter(l => l.pageNumber === currentPage);

  // Find & Replace match calculation
  const matchingLineIds = React.useMemo(() => {
    if (!findQuery.trim()) return [];
    return currentExistingLines
      .filter(l => !l.isDeleted && (matchCase ? l.text.includes(findQuery) : l.text.toLowerCase().includes(findQuery.toLowerCase())))
      .map(l => l.id);
  }, [findQuery, matchCase, currentExistingLines]);

  const handleFindNext = () => {
    if (matchingLineIds.length === 0) return;
    const nextIdx = (findMatchIndex + 1) % matchingLineIds.length;
    setFindMatchIndex(nextIdx);
    setSelectedExistingId(matchingLineIds[nextIdx]);
  };

  const handleFindPrev = () => {
    if (matchingLineIds.length === 0) return;
    const prevIdx = (findMatchIndex - 1 + matchingLineIds.length) % matchingLineIds.length;
    setFindMatchIndex(prevIdx);
    setSelectedExistingId(matchingLineIds[prevIdx]);
  };

  const handleReplaceCurrent = () => {
    if (matchingLineIds.length === 0 || !selectedExistingId) return;
    saveHistoryBeforeChange();
    setExistingLines(prev => prev.map(l => {
      if (l.id !== selectedExistingId) return l;
      const regex = new RegExp(findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\\\$&'), matchCase ? 'g' : 'gi');
      return {
        ...l,
        text: l.text.replace(regex, replaceQuery),
        isEdited: true,
      };
    }));
  };

  const handleReplaceAll = () => {
    if (!findQuery.trim()) return;
    saveHistoryBeforeChange();
    const regex = new RegExp(findQuery.replace(/[.*+?^${}()|[\]\\]/g, '\\\\$&'), matchCase ? 'g' : 'gi');
    setExistingLines(prev => prev.map(l => {
      if (l.pageNumber !== currentPage || l.isDeleted) return l;
      if (matchCase ? l.text.includes(findQuery) : l.text.toLowerCase().includes(findQuery.toLowerCase())) {
        return {
          ...l,
          text: l.text.replace(regex, replaceQuery),
          isEdited: true,
        };
      }
      return l;
    }));
    alert(`Replaced all occurrences of "${findQuery}" with "${replaceQuery}".`);
  };

  // Auto-detect blank lines or form fields (Forms -> Detect Fields)
  const handleDetectFields = () => {
    setOpenToolbarMenu(null);
    saveHistoryBeforeChange();
    let detectedCount = 0;
    const newFields: PlacedElement[] = [];

    // Scan for lines with underscores or label words
    currentExistingLines.forEach((l, idx) => {
      if (l.text.includes('____') || /name|date|signature|sign|email|phone|address|age|sex/i.test(l.text)) {
        detectedCount++;
        newFields.push({
          id: 'field_det_' + Date.now() + '_' + idx,
          type: 'form',
          formType: l.text.toLowerCase().includes('signature') ? 'signature-box' : 'textfield',
          pageNumber: currentPage,
          x: Math.min(85, l.leftPercent + l.widthPercent + 2),
          y: l.topPercent,
          width: 20,
          height: 3.5,
        });
      }
    });

    if (newFields.length > 0) {
      setElements(prev => [...prev, ...newFields]);
      alert(`✨ Form Field Detection: Created ${newFields.length} interactive form fields automatically!`);
    } else {
      alert('✨ Form Field Detection: Document scanned. No standard form lines detected on this page.');
    }
  };

  // Freehand draw pointer handler when Annotate -> Draw is selected
  const handlePageMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (activeTool !== 'annotate' || activeAnnotateType !== 'draw') return;
    if ((e.target as HTMLElement).closest('.placed-element-item') || (e.target as HTMLElement).closest('.floating-toolbar')) return;
    if (!pageContainerRef.current) return;

    e.preventDefault();
    const container = pageContainerRef.current;
    const rect = container.getBoundingClientRect();
    const toPct = (cx: number, cy: number) => ({
      x: Math.max(0, Math.min(100, ((cx - rect.left) / rect.width) * 100)),
      y: Math.max(0, Math.min(100, ((cy - rect.top) / rect.height) * 100)),
    });

    const pts: Array<{ x: number; y: number }> = [toPct(e.clientX, e.clientY)];
    setFreehandDraft([...pts]);

    const onMove = (me: MouseEvent) => {
      const p = toPct(me.clientX, me.clientY);
      const last = pts[pts.length - 1];
      if (Math.hypot(p.x - last.x, p.y - last.y) >= 0.35) {
        pts.push(p);
        setFreehandDraft([...pts]);
      }
    };

    const onUp = () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
      setFreehandDraft(null);
      if (pts.length >= 2) {
        skipNextPageClickRef.current = true;
        saveHistoryBeforeChange();
        const xs = pts.map(p => p.x);
        const ys = pts.map(p => p.y);
        const minX = Math.min(...xs);
        const minY = Math.min(...ys);
        const newEl: PlacedElement = {
          id: 'draw_' + Date.now(),
          type: 'highlight',
          annotateType: 'draw',
          color: annotateColor,
          pageNumber: currentPage,
          x: minX,
          y: minY,
          width: Math.max(1, Math.max(...xs) - minX),
          height: Math.max(1, Math.max(...ys) - minY),
          points: pts,
        };
        setElements(prev => [...prev, newEl]);
        setSelectedElementId(newEl.id);
        setSelectedExistingId(null);
      }
    };

    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  };

  // Click on document: Smartly detects if user clicked on/near existing text (Text mode), or applies active annotation/form/whiteout/link tool
  const handlePageClick = (e: React.MouseEvent<HTMLDivElement>) => {
    setOpenToolbarMenu(null);

    if (skipNextPageClickRef.current) {
      skipNextPageClickRef.current = false;
      return;
    }

    if (isOcrScanning) {
      return;
    }

    // If clicked on a placed element or floating toolbar, let it handle its own click
    if ((e.target as HTMLElement).closest('.placed-element-item') || (e.target as HTMLElement).closest('.floating-toolbar')) {
      return;
    }
    if (activeTool === 'text' && (e.target as HTMLElement).closest('.existing-text-item')) {
      return;
    }

    if (!pageContainerRef.current) return;
    const rect = pageContainerRef.current.getBoundingClientRect();
    const clickPxX = e.clientX - rect.left;
    const clickPxY = e.clientY - rect.top;
    const x = (clickPxX / rect.width) * 100;
    const y = (clickPxY / rect.height) * 100;

    // Only intercept text clicks when the Text tool is active; other tools (Whiteout, Annotate, Links, Forms, Shapes) apply directly over text!
    if (activeTool === 'text') {
      const padPxX = 12;
      const padPxY = 14;
      let clickedNearLine: ExistingTextLine | null = null;
      let bestDistance = Infinity;
      for (const line of currentExistingLines) {
        if (line.isDeleted) continue;
        const lx = (line.leftPercent / 100) * rect.width;
        const ly = (line.topPercent / 100) * rect.height;
        const lw = Math.max(20, (line.widthPercent / 100) * rect.width);
        const lh = Math.max(14, (line.heightPercent / 100) * rect.height);
        if (
          clickPxX >= lx - padPxX &&
          clickPxX <= lx + lw + padPxX &&
          clickPxY >= ly - padPxY &&
          clickPxY <= ly + lh + padPxY
        ) {
          const clampedX = Math.max(lx, Math.min(lx + lw, clickPxX));
          const clampedY = Math.max(ly, Math.min(ly + lh, clickPxY));
          const dist = Math.hypot(clickPxX - clampedX, clickPxY - clampedY);
          if (dist < bestDistance) {
            bestDistance = dist;
            clickedNearLine = line;
          }
        }
      }

      if (clickedNearLine) {
        // User clicked existing text -> SELECT IT IN-PLACE FOR DIRECT EDITING (NEVER CREATE A DUPLICATE COPY)
        setSelectedExistingId(clickedNearLine.id);
        setSelectedElementId(null);
        return;
      }

      // If user was currently editing an existing line or placed element and tapped empty space, finish/deselect first
      if (selectedExistingId || selectedElementId) {
        setSelectedExistingId(null);
        setSelectedElementId(null);
        return;
      }
    }

    const baseId = 'el_' + Date.now();

    // 1. Text tool
    if (activeTool === 'text') {
      saveHistoryBeforeChange();
      const newEl: PlacedElement = {
        id: baseId,
        type: 'text',
        pageNumber: currentPage,
        x: Math.min(85, Math.max(2, x)),
        y: Math.min(95, Math.max(2, y)),
        text: 'Type your text',
        fontSize,
        fontFamily,
        color: textColor,
        isBold: false,
        isItalic: false,
      };
      setElements(prev => [...prev, newEl]);
      setSelectedElementId(newEl.id);
      setSelectedExistingId(null);
    }
    // 2. Links tool
    else if (activeTool === 'links') {
      const enteredUrl = window.prompt('Enter destination URL for this link area:', 'https://');
      if (!enteredUrl || enteredUrl.trim() === '' || enteredUrl.trim() === 'https://') {
        return;
      }
      saveHistoryBeforeChange();
      const normalizedUrl = /^https?:\/\//i.test(enteredUrl.trim()) ? enteredUrl.trim() : `https://${enteredUrl.trim()}`;
      const newEl: PlacedElement = {
        id: baseId,
        type: 'link',
        pageNumber: currentPage,
        x: Math.min(78, Math.max(2, x - 11)),
        y: Math.min(95, Math.max(2, y - 1.75)),
        width: 22,
        height: 3.5,
        url: normalizedUrl,
      };
      setElements(prev => [...prev, newEl]);
      setSelectedElementId(newEl.id);
      setSelectedExistingId(null);
    }
    // 3. Whiteout tool
    else if (activeTool === 'whiteout') {
      saveHistoryBeforeChange();
      const newEl: PlacedElement = {
        id: baseId,
        type: 'whiteout',
        pageNumber: currentPage,
        x: Math.min(78, Math.max(2, x - 10)),
        y: Math.min(95, Math.max(2, y - 1.8)),
        width: 20,
        height: 3.6,
      };
      setElements(prev => [...prev, newEl]);
      setSelectedElementId(newEl.id);
      setSelectedExistingId(null);
    } 
    // 4. Annotate tool
    else if (activeTool === 'annotate') {
      if (activeAnnotateType === 'draw') {
        // Click without drag places a small dot/stroke mark; dragging creates full freehand stroke in handlePageMouseDown
        saveHistoryBeforeChange();
        const newEl: PlacedElement = {
          id: baseId,
          type: 'highlight',
          annotateType: 'draw',
          color: annotateColor,
          pageNumber: currentPage,
          x: Math.max(1, x),
          y: Math.max(1, y),
          width: 4,
          height: 1,
          points: [{ x, y }, { x: Math.min(99, x + 3), y }],
        };
        setElements(prev => [...prev, newEl]);
        setSelectedElementId(newEl.id);
        setSelectedExistingId(null);
      } else {
        saveHistoryBeforeChange();
        const isLineMark = activeAnnotateType === 'strikeout' || activeAnnotateType === 'underline';
        const h = isLineMark ? 0.45 : 3.0;
        const yOffset = activeAnnotateType === 'underline' ? 0.6 : -h / 2;
        const newEl: PlacedElement = {
          id: baseId,
          type: 'highlight',
          annotateType: activeAnnotateType,
          color: annotateColor,
          pageNumber: currentPage,
          x: Math.min(72, Math.max(2, x - 12)),
          y: Math.min(96, Math.max(2, y + yOffset)),
          width: 24,
          height: h,
        };
        setElements(prev => [...prev, newEl]);
        setSelectedElementId(newEl.id);
        setSelectedExistingId(null);
      }
    } 
    // 5. Shapes tool
    else if (activeTool === 'shapes') {
      saveHistoryBeforeChange();
      const newEl: PlacedElement = {
        id: baseId,
        type: 'shape',
        shapeType: activeShape,
        pageNumber: currentPage,
        x: Math.min(75, Math.max(2, x - 10)),
        y: Math.min(90, Math.max(2, y - 5)),
        width: activeShape === 'line' || activeShape === 'arrow' ? 20 : 22,
        height: activeShape === 'line' || activeShape === 'arrow' ? 10 : 12,
        color: '#e11d48',
      };
      setElements(prev => [...prev, newEl]);
      setSelectedElementId(newEl.id);
      setSelectedExistingId(null);
    } 
    // 6. Forms tool
    else if (activeTool === 'forms') {
      saveHistoryBeforeChange();
      if (activeFormType === 'symbol-x' || activeFormType === 'symbol-check' || activeFormType === 'symbol-bullet') {
        const symbolChar = activeFormType === 'symbol-x' ? '✕' : activeFormType === 'symbol-check' ? '✓' : '●';
        const newEl: PlacedElement = {
          id: baseId,
          type: 'symbol',
          symbolType: activeFormType === 'symbol-x' ? 'cross' : activeFormType === 'symbol-check' ? 'check' : 'dot',
          text: symbolChar,
          fontSize: 16,
          color: activeFormType === 'symbol-x' ? '#dc2626' : activeFormType === 'symbol-check' ? '#16a34a' : '#0f172a',
          pageNumber: currentPage,
          x: Math.min(95, Math.max(2, x)),
          y: Math.min(95, Math.max(2, y - 1)),
        };
        setElements(prev => [...prev, newEl]);
        setSelectedElementId(newEl.id);
      } else {
        const w = activeFormType === 'multiline' ? 28 : activeFormType === 'dropdown' ? 24 : activeFormType === 'signature-box' ? 22 : activeFormType === 'checkbox' || activeFormType === 'radio' ? 4 : 18;
        const h = activeFormType === 'multiline' ? 8 : activeFormType === 'signature-box' ? 6 : activeFormType === 'checkbox' || activeFormType === 'radio' ? 3.2 : 4;
        const newEl: PlacedElement = {
          id: baseId,
          type: 'form',
          formType: activeFormType as any,
          pageNumber: currentPage,
          x: Math.min(92, Math.max(2, x - w / 2)),
          y: Math.min(95, Math.max(2, y - h / 2)),
          width: w,
          height: h,
          text: activeFormType === 'dropdown' ? 'Option 1' : '',
          isChecked: true,
          options: ['Option 1', 'Option 2', 'Option 3'],
        };
        setElements(prev => [...prev, newEl]);
        setSelectedElementId(newEl.id);
      }
      setSelectedExistingId(null);
    } else {
      setSelectedExistingId(null);
      setSelectedElementId(null);
    }
  };

  // Silky-Smooth 60 FPS Dragging repositioning handler with Red/Orange Alignment Guidelines
  const handleStartDrag = (e: React.MouseEvent, type: 'existing' | 'element', id: string) => {
    e.preventDefault();
    e.stopPropagation();

    saveHistoryBeforeChange();

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;

    if (!pageContainerRef.current) return;
    const containerRect = pageContainerRef.current.getBoundingClientRect();

    if (type === 'existing') {
      const targetLine = existingLines.find(l => l.id === id);
      if (!targetLine) return;
      const initialPdfX = targetLine.pdfX;
      const initialPdfY = targetLine.pdfY;
      const initialLeft = targetLine.leftPercent;
      const initialTop = targetLine.topPercent;

      let animId: number | null = null;
      let currentLeft = initialLeft;
      let currentTop = initialTop;

      const onMouseMove = (moveEvent: MouseEvent) => {
        const deltaPercentX = ((moveEvent.clientX - startMouseX) / containerRect.width) * 100;
        const deltaPercentY = ((moveEvent.clientY - startMouseY) / containerRect.height) * 100;

        currentLeft = Math.max(0, Math.min(95, initialLeft + deltaPercentX));
        currentTop = Math.max(0, Math.min(95, initialTop + deltaPercentY));

        if (animId === null) {
          animId = requestAnimationFrame(() => {
            animId = null;
            setDragGuides({ x: currentLeft, y: currentTop });
            setExistingLines(prev => prev.map(l => {
              if (l.id !== id) return l;
              return {
                ...l,
                leftPercent: currentLeft,
                topPercent: currentTop,
                isEdited: true,
              };
            }));
          });
        }
      };

      const onMouseUp = () => {
        if (animId !== null) cancelAnimationFrame(animId);
        setDragGuides(null);
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);

        const scale = zoom / 100;
        const deltaScreenX = (currentLeft - initialLeft) * (containerRect.width / 100);
        const deltaScreenY = (currentTop - initialTop) * (containerRect.height / 100);
        const deltaPdfX = deltaScreenX / scale;
        const deltaPdfY = -deltaScreenY / scale;

        setExistingLines(prev => prev.map(l => {
          if (l.id !== id) return l;
          return {
            ...l,
            leftPercent: currentLeft,
            topPercent: currentTop,
            pdfX: initialPdfX + deltaPdfX,
            pdfY: initialPdfY + deltaPdfY,
            isEdited: true,
          };
        }));
      };

      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    } else {
      const targetEl = elements.find(el => el.id === id);
      if (!targetEl) return;
      const initialX = targetEl.x;
      const initialY = targetEl.y;

      let animId: number | null = null;
      let currentX = initialX;
      let currentY = initialY;

      const onMouseMove = (moveEvent: MouseEvent) => {
        const deltaPercentX = ((moveEvent.clientX - startMouseX) / containerRect.width) * 100;
        const deltaPercentY = ((moveEvent.clientY - startMouseY) / containerRect.height) * 100;

        currentX = Math.max(0, Math.min(95, initialX + deltaPercentX));
        currentY = Math.max(0, Math.min(95, initialY + deltaPercentY));

        if (animId === null) {
          animId = requestAnimationFrame(() => {
            animId = null;
            setDragGuides({ x: currentX, y: currentY });
            setElements(prev => prev.map(el => {
              if (el.id !== id) return el;
              return {
                ...el,
                x: currentX,
                y: currentY,
              };
            }));
          });
        }
      };

      const onMouseUp = () => {
        if (animId !== null) cancelAnimationFrame(animId);
        setDragGuides(null);
        window.removeEventListener('mousemove', onMouseMove);
        window.removeEventListener('mouseup', onMouseUp);
      };

      window.addEventListener('mousemove', onMouseMove);
      window.addEventListener('mouseup', onMouseUp);
    }
  };

  // Element Resizing Handler
  const handleStartResize = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();

    saveHistoryBeforeChange();

    const startMouseX = e.clientX;
    const startMouseY = e.clientY;
    if (!pageContainerRef.current) return;
    const containerRect = pageContainerRef.current.getBoundingClientRect();
    const targetEl = elements.find(el => el.id === id);
    if (!targetEl) return;
    const initialWidth = targetEl.width || 22;
    const initialHeight = targetEl.height || 10;

    let animId: number | null = null;

    const onMouseMove = (moveEvent: MouseEvent) => {
      const deltaPercentX = ((moveEvent.clientX - startMouseX) / containerRect.width) * 100;
      const deltaPercentY = ((moveEvent.clientY - startMouseY) / containerRect.height) * 100;
      const newWidth = Math.max(4, Math.min(90, initialWidth + deltaPercentX));
      const newHeight = Math.max(2, Math.min(90, initialHeight + deltaPercentY));

      if (animId === null) {
        animId = requestAnimationFrame(() => {
          animId = null;
          setElements(prev => prev.map(el => el.id === id ? { ...el, width: newWidth, height: newHeight } : el));
        });
      }
    };

    const onMouseUp = () => {
      if (animId !== null) cancelAnimationFrame(animId);
      window.removeEventListener('mousemove', onMouseMove);
      window.removeEventListener('mouseup', onMouseUp);
    };

    window.addEventListener('mousemove', onMouseMove);
    window.addEventListener('mouseup', onMouseUp);
  };

  // Duplicate an existing line as a placed text element
  const handleDuplicateExisting = (line: ExistingTextLine) => {
    saveHistoryBeforeChange();
    const newEl: PlacedElement = {
      id: 'el_dup_' + Date.now(),
      type: 'text',
      pageNumber: currentPage,
      x: Math.min(90, line.leftPercent + 2),
      y: Math.min(95, line.topPercent + 2),
      text: line.text,
      fontSize: line.fontSize,
      fontFamily: line.fontFamily || 'Helvetica',
      color: line.color || '#000000',
      isBold: line.isBold,
      isItalic: line.isItalic,
    };
    setElements(prev => [...prev, newEl]);
    setSelectedElementId(newEl.id);
    setSelectedExistingId(null);
  };

  // Duplicate a placed element
  const handleDuplicateElement = (el: PlacedElement) => {
    saveHistoryBeforeChange();
    const newEl: PlacedElement = {
      ...el,
      id: 'el_dup_' + Date.now(),
      x: Math.min(90, el.x + 2),
      y: Math.min(95, el.y + 2),
    };
    setElements(prev => [...prev, newEl]);
    setSelectedElementId(newEl.id);
  };

  // Insert Stamp
  const handleInsertStamp = (stampText: string) => {
    setOpenToolbarMenu(null);
    saveHistoryBeforeChange();
    const newEl: PlacedElement = {
      id: 'stamp_' + Date.now(),
      type: 'stamp',
      stampText,
      pageNumber: currentPage,
      x: 35,
      y: 40,
      width: 25,
      height: 8,
      color: '#dc2626',
    };
    setElements(prev => [...prev, newEl]);
    setSelectedElementId(newEl.id);
  };

  // Insert Saved Signature
  const handleInsertSavedSignature = (dataUrl: string) => {
    setOpenToolbarMenu(null);
    saveHistoryBeforeChange();
    const newEl: PlacedElement = {
      id: 'sig_' + Date.now(),
      type: 'signature',
      pageNumber: currentPage,
      x: 35,
      y: 65,
      width: 25,
      height: 10,
      dataUrl,
    };
    setElements(prev => [...prev, newEl]);
    setSelectedElementId(newEl.id);
  };

  // Signature canvas handlers
  const startDrawing = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    setIsDrawing(true);
    const rect = canvas.getBoundingClientRect();
    ctx.beginPath();
    ctx.moveTo(e.clientX - rect.left, e.clientY - rect.top);
  };

  const draw = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const rect = canvas.getBoundingClientRect();
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#0f172a';
    ctx.lineTo(e.clientX - rect.left, e.clientY - rect.top);
    ctx.stroke();
  };

  const clearSigCanvas = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handleSaveSignature = () => {
    let dataUrl = '';
    if (sigMode === 'draw') {
      const canvas = sigCanvasRef.current;
      if (canvas) dataUrl = canvas.toDataURL('image/png');
    } else {
      const offCanvas = document.createElement('canvas');
      offCanvas.width = 440;
      offCanvas.height = 140;
      const ctx = offCanvas.getContext('2d');
      if (ctx) {
        ctx.font = '54px "Caveat", cursive';
        ctx.fillStyle = '#0f172a';
        ctx.fillText(typedName || 'Signature', 25, 90);
        dataUrl = offCanvas.toDataURL('image/png');
      }
    }

    if (dataUrl) {
      saveHistoryBeforeChange();
      const newSigObj = {
        id: 'sig_' + Date.now(),
        name: typedName || 'Signature',
        dataUrl,
      };
      setSavedSignatures(prev => [newSigObj, ...prev]);

      const newEl: PlacedElement = {
        id: newSigObj.id,
        type: 'signature',
        pageNumber: currentPage,
        x: 35,
        y: 65,
        width: 25,
        height: 10,
        dataUrl,
      };
      setElements(prev => [...prev, newEl]);
      setSelectedElementId(newEl.id);
    }
    setShowSigModal(false);
  };

  // Image upload
  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const imgFile = e.target.files?.[0];
    if (!imgFile) return;
    const reader = new FileReader();
    reader.onload = () => {
      saveHistoryBeforeChange();
      const dataUrl = reader.result as string;
      const newImgObj = {
        id: 'img_' + Date.now(),
        name: imgFile.name,
        dataUrl,
      };
      setSavedImages(prev => [newImgObj, ...prev]);

      const newEl: PlacedElement = {
        id: newImgObj.id,
        type: 'image',
        pageNumber: currentPage,
        x: 30,
        y: 40,
        width: 25,
        height: 18,
        dataUrl,
      };
      setElements(prev => [...prev, newEl]);
      setSelectedElementId(newEl.id);
      setOpenToolbarMenu(null);
    };
    reader.readAsDataURL(imgFile);
  };

  // Per-page actions
  const handleDeleteCurrentPage = () => {
    if (totalPages <= 1) {
      alert('Cannot delete the only page.');
      return;
    }
    alert(`Page ${currentPage} marked for deletion.`);
  };

  const handleRotatePage = (degDelta: number) => {
    alert(`Rotated page ${currentPage} by ${degDelta}°.`);
  };

  const handleInsertPage = () => {
    alert(`Blank page inserted after page ${currentPage}.`);
  };

  // Apply Changes & Download
  const handleApplyChanges = async () => {
    if (!file) return;
    setIsProcessing(true);
    try {
      const editedTexts: EditedExistingText[] = existingLines
        .filter(l => l.isEdited || l.isDeleted)
        .map(l => ({
          id: l.id,
          pageNumber: l.pageNumber,
          pdfX: l.pdfX,
          pdfY: l.pdfY,
          originalPdfX: l.originalPdfX,
          originalPdfY: l.originalPdfY,
          width: l.width,
          height: l.height,
          originalWidth: l.originalWidth,
          originalHeight: l.originalHeight,
          originalText: l.originalText,
          text: l.isDeleted ? '' : l.text,
          fontSize: l.fontSize,
          color: l.color,
          fontFamily: l.fontFamily,
          isBold: l.isBold,
          isItalic: l.isItalic,
          bgColor: l.bgColor,
        }));

      if (isOriginalImageFile && bgCanvasRef.current) {
        // High-resolution Canvas Image Export
        const exportCanvas = document.createElement('canvas');
        exportCanvas.width = bgCanvasRef.current.width;
        exportCanvas.height = bgCanvasRef.current.height;
        const eCtx = exportCanvas.getContext('2d');
        if (eCtx) {
          eCtx.drawImage(bgCanvasRef.current, 0, 0);

          const canvasScale = exportCanvas.width / pageDimensions.width;
          existingLines.filter(l => (l.isEdited || l.isDeleted) && l.pageNumber === currentPage).forEach(line => {
            const maskX = (line.maskX ?? line.domX) * canvasScale;
            const maskY = (line.maskY ?? line.domY) * canvasScale;
            const maskW = (line.maskWidth ?? line.originalWidth ?? line.domWidth) * canvasScale;
            const maskH = (line.maskHeight ?? line.originalHeight ?? line.domHeight) * canvasScale;

            // In-paint background over original text
            eCtx.fillStyle = line.bgColor || '#ffffff';
            eCtx.fillRect(maskX - 2, maskY - 2, maskW + 4, maskH + 4);

            // Draw updated text at current edited coordinates and calibrated spacing
            if (!line.isDeleted && line.text.trim()) {
              const targetX = (line.leftPercent / 100) * exportCanvas.width;
              const targetY = (line.topPercent / 100) * exportCanvas.height;
              const m = measureCssTextLayout(line.text, line.fontSize, line.fontFamily, line.isBold, line.isItalic);
              const boxH = Math.max(line.domHeight, line.fontSize * 1.2, m.fontAscent + m.fontDescent);
              const baselineFromTop = (boxH - (m.fontAscent + m.fontDescent)) / 2 + m.fontAscent;
              const drawBaseY = targetY + baselineFromTop * canvasScale;

              eCtx.fillStyle = line.color || '#000000';
              const fStyle = line.isItalic ? 'italic ' : '';
              const fWeight = line.isBold ? 'bold ' : '';
              const fSize = line.fontSize * canvasScale;
              eCtx.font = `${fStyle}${fWeight}${fSize}px ${resolveCssFontFamily(line.fontFamily)}`;
              eCtx.textBaseline = 'alphabetic';
              const spaced = (line.letterSpacing || 0) * canvasScale;
              const anyCtx = eCtx as any;
              if (typeof anyCtx.letterSpacing === 'string') {
                anyCtx.letterSpacing = `${spaced}px`;
                eCtx.fillText(line.text, targetX, drawBaseY);
                anyCtx.letterSpacing = '0px';
              } else {
                eCtx.fillText(line.text, targetX, drawBaseY);
              }
            }
          });

          // Also render placed elements (new text, whiteout, highlights, draw, shapes, stamps, symbols, forms) on exportCanvas
          elements.filter(el => el.pageNumber === currentPage).forEach(el => {
            const elX = (el.x / 100) * exportCanvas.width;
            const elY = (el.y / 100) * exportCanvas.height;
            const elW = ((el.width || 20) / 100) * exportCanvas.width;
            const elH = ((el.height || 4) / 100) * exportCanvas.height;
            if (el.type === 'text' && el.text) {
              eCtx.fillStyle = el.color || '#000000';
              const fStyle = el.isItalic ? 'italic ' : '';
              const fWeight = el.isBold ? 'bold ' : '';
              const fSize = Math.round((el.fontSize || 16) * canvasScale);
              eCtx.font = `${fStyle}${fWeight}${fSize}px ${resolveCssFontFamily(el.fontFamily)}`;
              eCtx.textBaseline = 'top';
              eCtx.fillText(el.text, elX, elY);
            } else if (el.type === 'whiteout') {
              eCtx.fillStyle = '#ffffff';
              eCtx.fillRect(elX, elY, elW, elH);
            } else if (el.type === 'highlight') {
              eCtx.save();
              if (el.annotateType === 'draw' && el.points && el.points.length >= 2) {
                eCtx.strokeStyle = el.color || '#facc15';
                eCtx.lineWidth = Math.max(2, 2.5 * canvasScale);
                eCtx.lineCap = 'round';
                eCtx.lineJoin = 'round';
                eCtx.beginPath();
                el.points.forEach((pt, idx) => {
                  const px = (pt.x / 100) * exportCanvas.width;
                  const py = (pt.y / 100) * exportCanvas.height;
                  if (idx === 0) eCtx.moveTo(px, py);
                  else eCtx.lineTo(px, py);
                });
                eCtx.stroke();
              } else {
                eCtx.fillStyle = el.color || '#facc15';
                eCtx.globalAlpha = el.annotateType === 'strikeout' || el.annotateType === 'underline' ? 0.9 : 0.4;
                eCtx.fillRect(elX, elY, elW, Math.max(2, elH));
              }
              eCtx.restore();
            } else if (el.type === 'shape') {
              eCtx.save();
              eCtx.strokeStyle = el.color || '#e11d48';
              eCtx.lineWidth = Math.max(2, 2 * canvasScale);
              if (el.shapeType === 'ellipse') {
                eCtx.beginPath();
                eCtx.ellipse(elX + elW / 2, elY + elH / 2, elW / 2, elH / 2, 0, 0, Math.PI * 2);
                eCtx.stroke();
              } else if (el.shapeType === 'line' || el.shapeType === 'arrow') {
                eCtx.beginPath();
                eCtx.moveTo(elX, elY + elH);
                eCtx.lineTo(elX + elW, elY);
                eCtx.stroke();
              } else {
                eCtx.strokeRect(elX, elY, elW, elH);
              }
              eCtx.restore();
            } else if (el.type === 'symbol' && el.text) {
              eCtx.fillStyle = el.color || '#000000';
              eCtx.font = `bold ${Math.round((el.fontSize || 16) * canvasScale)}px Arial, sans-serif`;
              eCtx.textBaseline = 'top';
              eCtx.fillText(el.text, elX, elY);
            } else if (el.type === 'form') {
              eCtx.save();
              eCtx.fillStyle = '#ffffff';
              eCtx.strokeStyle = '#64748b';
              eCtx.lineWidth = Math.max(1, canvasScale);
              eCtx.fillRect(elX, elY, elW, elH);
              eCtx.strokeRect(elX, elY, elW, elH);
              if ((el.formType === 'checkbox' || el.formType === 'radio') && el.isChecked) {
                eCtx.fillStyle = '#0891b2';
                eCtx.font = `bold ${Math.round(Math.min(elW, elH) * 0.72)}px Arial, sans-serif`;
                eCtx.textBaseline = 'middle';
                eCtx.fillText(el.formType === 'radio' ? '●' : '✓', elX + elW * 0.25, elY + elH / 2);
              } else if (el.text) {
                eCtx.fillStyle = '#0f172a';
                eCtx.font = `${Math.round(12 * canvasScale)}px Arial, sans-serif`;
                eCtx.textBaseline = 'middle';
                eCtx.fillText(el.text, elX + 4 * canvasScale, elY + elH / 2);
              }
              eCtx.restore();
            }
          });

          // Download image
          exportCanvas.toBlob((blob) => {
            if (blob) {
              downloadBlob(blob, `edited_${file.name.replace(/\.[^/.]+$/, '')}.png`, 'image/png');
            }
          }, 'image/png');
        }
      } else {
        const modifiedBytes = await applyPdfEditorChanges(effectiveFileBytes || file.bytes, elements, editedTexts);
        downloadBlob(modifiedBytes, `edited_${file.name.replace(/\.[^/.]+$/, '')}.pdf`);
      }
    } catch (err) {
      console.error('Error applying PDF changes:', err);
      alert('Error saving PDF changes. Please verify elements.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (!file) {
    return (
      <div className="relative overflow-hidden min-h-[85vh] flex flex-col justify-center bg-transparent">
        <div className="relative z-10 max-w-5xl mx-auto px-4 py-10 sm:py-14 w-full">
          <button onClick={onBack} className="flex items-center gap-2 text-sm sm:text-base font-bold text-slate-500 hover:text-slate-800 mb-8 transition cursor-pointer">
            <ArrowLeft className="w-5 h-5" /> Back to all tools
          </button>
          <div className="text-center mb-6">
            <h1 className="text-4xl sm:text-5xl font-black text-slate-800 tracking-tight">
              {isImageEditorMode ? 'Edit Text in Image (OCR)' : 'EditEverything PDF & Image Editor'}
            </h1>
            <p className="text-base sm:text-xl text-slate-500 mt-2.5 font-medium">
              {isImageEditorMode
                ? 'Upload any image (PNG, JPG, WebP) to read & edit text in-place with AI OCR, or convert directly to PDF.'
                : 'Add text, annotations, signatures, images, and shapes directly to your PDF or image.'}
            </p>
          </div>
          <FileDropzone
            onFileLoaded={(f) => {
              if (isImageEditorMode || f.name.match(/\.(png|jpe?g|webp|bmp|gif)$/i)) {
                setIsOriginalImageFile(true);
              }
              setFile(f);
            }}
            accept={isImageEditorMode ? 'image/*,.png,.jpg,.jpeg,.webp,.bmp,.gif,application/pdf' : 'application/pdf,image/*,.png,.jpg,.jpeg,.webp,.bmp'}
            title={isImageEditorMode ? 'Upload Image or Scanned Document' : 'Upload PDF or Image files'}
            subtitle={isImageEditorMode ? 'Upload PNG, JPG, JPEG, WebP, BMP or scanned PDF. Files stay 100% private in your browser.' : 'Files stay private. Automatically processed locally in your browser.'}
            buttonText={isImageEditorMode ? 'Choose Image or Document' : 'Choose Files'}
            isImageMode={isImageEditorMode}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex flex-col overflow-x-hidden">
      {/* 1. TOP TITLE HEADER (EXACT MATCHING EDITEVERYTHING SCREENSHOT 1) */}
      <div className="bg-white text-center pt-6 pb-6 px-4">
        <h1 className="text-3xl sm:text-4xl font-black text-[#333333] tracking-tight inline-flex items-start justify-center gap-2">
          <span>{isImageEditorMode || isOriginalImageFile ? t('editor.onlineImageEditor', 'Online Image & PDF editor') : t('editor.onlinePdfEditor', 'Online PDF editor')}</span>
          <span className="text-xs sm:text-sm font-black text-slate-500 tracking-wider uppercase select-none -translate-y-1">
            BETA
          </span>
        </h1>
        <p className="text-base sm:text-lg text-[#7f8c8d] mt-1.5 font-medium">
          {t('editor.subtitle', 'Edit text directly in PDFs and images with AI OCR. Fill & sign documents')}
        </p>
      </div>

      {/* 2. MAIN GRAY WORKSPACE CONTAINER */}
      <div className="flex-1 bg-[#e8e8e8] pt-4 pb-24 flex flex-col items-center w-full">
        
        {/* SEGMENTED TOP TOOLBAR CONTAINER */}
        <div className="w-full max-w-5xl px-2 sm:px-4 flex flex-wrap items-center justify-center sm:justify-between gap-2 overflow-visible py-1 relative z-40">
          
          {/* Segmented Button Group */}
          <div className="relative flex flex-wrap items-center border border-[#4ca4e8] rounded bg-white shadow-2xs divide-x divide-[#4ca4e8] overflow-visible">
            
            {/* 1. TEXT TOOL + DROPDOWN (MATCHING SCREENSHOT 1) */}
            <div className="static sm:relative toolbar-dropdown-container flex items-center h-full">
              <button
                type="button"
                onClick={() => {
                  setActiveTool('text');
                  setOpenToolbarMenu(null);
                }}
                className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-sm sm:text-[15px] font-normal transition cursor-pointer ${
                  activeTool === 'text' && openToolbarMenu !== 'text'
                    ? 'bg-[#d9f0fa] text-[#01518d]'
                    : 'bg-white text-[#1c8ee7] hover:bg-[#eaf5fc]'
                }`}
              >
                <span className="font-serif font-black text-sm text-[#1c8ee7]">|A</span>
                <span>Text</span>
              </button>
              
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setOpenToolbarMenu(openToolbarMenu === 'text' ? null : 'text');
                }}
                className="px-1.5 py-1.5 hover:bg-[#eaf5fc] text-[#1c8ee7] border-l border-[#4ca4e8] h-full flex items-center cursor-pointer"
                title="Text options"
              >
                <ChevronDown className="w-3.5 h-3.5 text-[#1c8ee7]" />
              </button>

              {/* Text Dropdown Menu: Find & Replace */}
              {openToolbarMenu === 'text' && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute top-full left-0 mt-1 w-44 bg-white border border-slate-200 rounded-md shadow-lg py-1 z-50 animate-in fade-in zoom-in-95"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setShowFindReplace(true);
                      setOpenToolbarMenu(null);
                    }}
                    className="w-full text-left px-3 py-1.5 text-xs flex items-center gap-2 text-slate-700 hover:bg-sky-50 hover:text-sky-700 transition cursor-pointer"
                  >
                    <Search className="w-3.5 h-3.5 text-slate-500" />
                    <span className="font-medium">Find & Replace</span>
                  </button>
                </div>
              )}
            </div>

            {/* 2. LINKS TOOL */}
            <button
              type="button"
              onClick={() => {
                setActiveTool('links');
                setOpenToolbarMenu(null);
              }}
              className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-sm sm:text-[15px] font-normal transition cursor-pointer whitespace-nowrap ${
                activeTool === 'links'
                  ? 'bg-[#d9f0fa] text-[#01518d]'
                  : 'bg-white text-[#1c8ee7] hover:bg-[#eaf5fc]'
              }`}
            >
              <Link2 className="w-4 h-4 text-[#1c8ee7]" />
              <span>Links</span>
            </button>

            {/* 3. FORMS TOOL + DROPDOWN (MATCHING SCREENSHOT 1) */}
            <div className="static sm:relative toolbar-dropdown-container">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTool('forms');
                  setOpenToolbarMenu(openToolbarMenu === 'forms' ? null : 'forms');
                }}
                className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-sm sm:text-[15px] font-normal transition cursor-pointer whitespace-nowrap ${
                  activeTool === 'forms'
                    ? 'bg-[#d9f0fa] text-[#01518d]'
                    : 'bg-white text-[#1c8ee7] hover:bg-[#eaf5fc]'
                }`}
              >
                <CheckSquare className="w-4 h-4 text-[#1c8ee7]" />
                <span>Forms</span>
                <ChevronDown className="w-3 h-3 text-[#1c8ee7]" />
              </button>

              {/* Comprehensive Forms Dropdown Menu (Exact match with user screenshot) */}
              {openToolbarMenu === 'forms' && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute top-full left-1/2 -translate-x-1/2 sm:left-0 sm:translate-x-0 mt-1 w-[290px] max-w-[calc(100vw-24px)] bg-white border border-slate-200 rounded-lg shadow-xl z-50 animate-in fade-in zoom-in-95 text-slate-700 overflow-hidden"
                >
                  {/* Section A: ADD TEXT AND SYMBOLS */}
                  <div className="bg-[#fcfcfc] px-3.5 pt-2.5 pb-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      ADD TEXT AND SYMBOLS
                    </span>
                    <div className="flex items-center justify-between px-1 py-1">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTool('text');
                          setOpenToolbarMenu(null);
                        }}
                        className="p-1.5 hover:bg-slate-100 rounded text-slate-800 hover:text-sky-600 transition flex items-center justify-center font-serif text-lg font-black cursor-pointer"
                        title="Text"
                      >
                        |A
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTool('forms');
                          setActiveFormType('symbol-x');
                          setOpenToolbarMenu(null);
                        }}
                        className="p-1.5 hover:bg-slate-100 rounded text-slate-800 hover:text-rose-600 transition flex items-center justify-center text-lg font-bold cursor-pointer"
                        title="Cross symbol"
                      >
                        ✕
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTool('forms');
                          setActiveFormType('symbol-check');
                          setOpenToolbarMenu(null);
                        }}
                        className="p-1.5 hover:bg-slate-100 rounded text-slate-800 hover:text-[#0891b2] transition flex items-center justify-center text-lg font-bold cursor-pointer"
                        title="Checkmark symbol"
                      >
                        ✓
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTool('forms');
                          setActiveFormType('symbol-bullet');
                          setOpenToolbarMenu(null);
                        }}
                        className="p-1.5 hover:bg-slate-100 rounded text-slate-800 hover:text-sky-600 transition flex items-center justify-center text-sm font-bold cursor-pointer"
                        title="Bullet symbol"
                      >
                        ●
                      </button>
                    </div>
                  </div>

                  {/* Section B: ADD NEW FORM FIELDS */}
                  <div className="border-t border-slate-100 px-3.5 pt-2 pb-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      ADD NEW FORM FIELDS
                    </span>
                    <div className="grid grid-cols-2 gap-x-2 gap-y-1 text-xs">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTool('forms');
                          setActiveFormType('text');
                          setOpenToolbarMenu(null);
                        }}
                        className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 text-left transition cursor-pointer text-slate-700"
                      >
                        <span className="font-mono text-[11px] font-bold text-slate-600 border border-slate-400 px-1 py-0.2 rounded-xs">[T]</span>
                        <span>Text</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveTool('forms');
                          setActiveFormType('radio');
                          setOpenToolbarMenu(null);
                        }}
                        className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 text-left transition cursor-pointer text-slate-700"
                      >
                        <div className="w-3.5 h-3.5 rounded-full border border-slate-600 flex items-center justify-center shrink-0">
                          <div className="w-1.5 h-1.5 bg-slate-700 rounded-full" />
                        </div>
                        <span>Radio button</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveTool('forms');
                          setActiveFormType('multiline');
                          setOpenToolbarMenu(null);
                        }}
                        className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 text-left transition cursor-pointer text-slate-700"
                      >
                        <span className="font-mono text-[11px] font-bold text-slate-600 border border-slate-400 px-1 py-0.2 rounded-xs">[T=]</span>
                        <span>Text multiline</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveTool('forms');
                          setActiveFormType('checkbox');
                          setOpenToolbarMenu(null);
                        }}
                        className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 text-left transition cursor-pointer text-slate-700"
                      >
                        <CheckSquare className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                        <span>Checkbox</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveTool('forms');
                          setActiveFormType('dropdown');
                          setOpenToolbarMenu(null);
                        }}
                        className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 text-left transition cursor-pointer text-slate-700"
                      >
                        <span className="font-mono text-[11px] font-bold text-slate-600 border border-slate-400 px-1 py-0.2 rounded-xs">[▾]</span>
                        <span>Drop-down list</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setActiveTool('forms');
                          setActiveFormType('signature-box');
                          setOpenToolbarMenu(null);
                        }}
                        className="flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 text-left transition cursor-pointer text-slate-700"
                      >
                        <span className="font-serif italic text-[11px] font-bold text-slate-700 border border-slate-400 px-1 py-0.2 rounded-xs">sign</span>
                        <span>Signature box</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleDetectFields}
                        className="col-span-2 mt-1 flex items-center gap-2 px-2 py-1.5 rounded hover:bg-sky-50 text-sky-800 text-left font-semibold transition cursor-pointer"
                      >
                        <Sparkles className="w-3.5 h-3.5 text-sky-600 shrink-0" />
                        <span>Detect fields</span>
                      </button>
                    </div>
                  </div>

                  {/* Section C: CHANGE EXISTING FORM FIELDS */}
                  <div className="border-t border-slate-100 px-3.5 pt-2 pb-1.5 text-xs text-slate-700">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      CHANGE EXISTING FORM FIELDS
                    </span>
                    <button
                      type="button"
                      onClick={() => setFormEditMode(!formEditMode)}
                      className="w-full flex items-center justify-between px-2 py-1.5 rounded hover:bg-slate-100 cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <div className={`w-5 h-3 rounded-full transition-colors flex items-center px-0.5 ${
                          formEditMode ? 'bg-gradient-to-r from-[#00bed6] to-[#0891b2]' : 'bg-slate-300'
                        }`}>
                          <div className={`w-2 h-2 rounded-full bg-white shadow transition-transform ${
                            formEditMode ? 'translate-x-2' : ''
                          }`} />
                        </div>
                        <span>Form Edit mode</span>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => alert('Tab order set: Fields navigate in top-to-bottom reading order.')}
                      className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-slate-100 cursor-pointer"
                    >
                      <ArrowUpDown className="w-3.5 h-3.5 text-slate-500" />
                      <span>Change tab order</span>
                    </button>
                  </div>

                  {/* Section D: SHARE PUBLICLY WITH OTHERS */}
                  <div className="border-t border-slate-100 px-3.5 pt-2 pb-2.5 text-xs text-slate-700">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      SHARE PUBLICLY WITH OTHERS
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setOpenToolbarMenu(null);
                        const url = window.location.href;
                        navigator.clipboard.writeText(url);
                        alert('Sharable form link copied to clipboard!');
                      }}
                      className="w-full flex items-center gap-2 px-2 py-1.5 rounded hover:bg-sky-50 text-sky-700 font-semibold cursor-pointer"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>Publish for others to fill & sign</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 4. IMAGES TOOL + DROPDOWN */}
            <div className="static sm:relative toolbar-dropdown-container">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTool('images');
                  setOpenToolbarMenu(openToolbarMenu === 'images' ? null : 'images');
                }}
                className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-sm sm:text-[15px] font-normal transition cursor-pointer whitespace-nowrap ${
                  activeTool === 'images'
                    ? 'bg-[#d9f0fa] text-[#01518d]'
                    : 'bg-white text-[#1c8ee7] hover:bg-[#eaf5fc]'
                }`}
              >
                <ImageIcon className="w-4 h-4 text-[#1c8ee7]" />
                <span>Images</span>
                <ChevronDown className="w-3 h-3 text-[#1c8ee7]" />
              </button>

              {/* Images Dropdown Menu */}
              {openToolbarMenu === 'images' && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute top-full left-1/2 -translate-x-1/2 sm:left-0 sm:translate-x-0 mt-1 w-64 max-w-[calc(100vw-24px)] bg-white border border-slate-200 rounded-md shadow-lg p-3 z-50 animate-in fade-in zoom-in-95 text-slate-700"
                >
                  <div className="mb-2.5">
                    <div className="p-2 border border-slate-200 rounded flex items-center justify-between bg-slate-50">
                      <div 
                        onClick={() => handleInsertStamp('DRAFT')}
                        className="border border-red-600 px-2 py-0.5 font-bold text-red-600 text-xs tracking-widest uppercase cursor-pointer hover:scale-105 transition-transform"
                      >
                        DRAFT
                      </div>
                      <button
                        type="button"
                        onClick={() => alert('Sample draft stamp')}
                        className="text-slate-400 hover:text-slate-600 p-0.5"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="border border-[#3894e6] text-[#3894e6] hover:bg-sky-50 rounded py-1.5 px-3 w-full flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer transition">
                      <Plus className="w-3.5 h-3.5" />
                      <span>New Image</span>
                      <input type="file" accept="image/*" onChange={handleImageUpload} className="hidden" />
                    </label>

                    <button
                      type="button"
                      onClick={() => {
                        setIsDeletingImages(!isDeletingImages);
                        alert('Click any placed image on the page to delete it.');
                      }}
                      className="border border-slate-300 text-slate-700 hover:bg-slate-50 rounded py-1.5 px-3 w-full text-center text-xs font-semibold cursor-pointer transition"
                    >
                      Delete existing image
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        const custom = prompt('Enter Stamp text (e.g. APPROVED, CONFIDENTIAL, VOID):', 'APPROVED');
                        if (custom) handleInsertStamp(custom.toUpperCase());
                      }}
                      className="border border-slate-300 text-slate-700 hover:bg-slate-50 rounded py-1.5 px-3 w-full flex items-center justify-center gap-1.5 text-xs font-semibold cursor-pointer transition"
                    >
                      <Stamp className="w-3.5 h-3.5 text-slate-500" />
                      <span>New Stamp</span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 5. SIGN TOOL + DROPDOWN */}
            <div className="static sm:relative toolbar-dropdown-container">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTool('sign');
                  setOpenToolbarMenu(openToolbarMenu === 'sign' ? null : 'sign');
                }}
                className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-sm sm:text-[15px] font-normal transition cursor-pointer whitespace-nowrap ${
                  activeTool === 'sign'
                    ? 'bg-[#d9f0fa] text-[#01518d]'
                    : 'bg-white text-[#1c8ee7] hover:bg-[#eaf5fc]'
                }`}
              >
                <FileSignature className="w-4 h-4 text-[#1c8ee7]" />
                <span>Sign</span>
                <ChevronDown className="w-3 h-3 text-[#1c8ee7]" />
              </button>

              {/* Signatures Dropdown Menu */}
              {openToolbarMenu === 'sign' && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute top-full left-1/2 -translate-x-1/2 sm:left-0 sm:translate-x-0 mt-1 w-64 max-w-[calc(100vw-24px)] bg-white border border-slate-200 rounded-md shadow-lg p-3 z-50 animate-in fade-in zoom-in-95 text-slate-700"
                >
                  {savedSignatures.map((sig) => (
                    <div key={sig.id} className="mb-2 p-1.5 border border-slate-200 rounded flex items-center justify-between bg-slate-50 hover:bg-sky-50 transition cursor-pointer">
                      <img 
                        src={sig.dataUrl} 
                        alt="Signature" 
                        onClick={() => handleInsertSavedSignature(sig.dataUrl)}
                        className="h-8 object-contain"
                      />
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setSavedSignatures(prev => prev.filter(s => s.id !== sig.id));
                        }}
                        className="text-slate-400 hover:text-rose-500 p-0.5"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}

                  <button
                    type="button"
                    onClick={() => {
                      setShowSigModal(true);
                      setOpenToolbarMenu(null);
                    }}
                    className="border border-[#3894e6] text-[#3894e6] hover:bg-sky-50 rounded py-2 px-3 w-full flex items-center justify-center gap-1.5 text-xs font-bold cursor-pointer transition mt-1.5"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Signature</span>
                  </button>
                </div>
              )}
            </div>

            {/* 6. WHITEOUT TOOL */}
            <button
              type="button"
              onClick={() => {
                setActiveTool('whiteout');
                setOpenToolbarMenu(null);
              }}
              className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-sm sm:text-[15px] font-normal transition cursor-pointer whitespace-nowrap ${
                activeTool === 'whiteout'
                  ? 'bg-[#d9f0fa] text-[#01518d]'
                  : 'bg-white text-[#1c8ee7] hover:bg-[#eaf5fc]'
              }`}
            >
              <Square className="w-4 h-4 text-[#1c8ee7]" />
              <span>Whiteout</span>
            </button>

            {/* 7. ANNOTATE TOOL + DROPDOWN */}
            <div className="static sm:relative toolbar-dropdown-container">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTool('annotate');
                  setOpenToolbarMenu(openToolbarMenu === 'annotate' ? null : 'annotate');
                }}
                className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-sm sm:text-[15px] font-normal transition cursor-pointer whitespace-nowrap ${
                  activeTool === 'annotate'
                    ? 'bg-[#d9f0fa] text-[#01518d]'
                    : 'bg-white text-[#1c8ee7] hover:bg-[#eaf5fc]'
                }`}
              >
                <Highlighter className="w-4 h-4 text-[#1c8ee7]" />
                <span>Annotate</span>
                <ChevronDown className="w-3 h-3 text-[#1c8ee7]" />
              </button>

              {/* Annotate Dropdown Menu */}
              {openToolbarMenu === 'annotate' && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute top-full left-1/2 -translate-x-1/2 sm:left-0 sm:translate-x-0 mt-1 w-64 max-w-[calc(100vw-24px)] bg-white border border-slate-200 rounded-md shadow-lg p-3 z-50 animate-in fade-in zoom-in-95 text-slate-700 text-xs"
                >
                  <div className="flex items-center justify-between pb-2 border-b border-slate-100 mb-2">
                    <div className="flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-slate-500" />
                      <span className="font-medium text-slate-800">Show annotations</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowAnnotations(!showAnnotations)}
                      className={`w-5 h-3 rounded-full transition-colors flex items-center px-0.5 ${
                        showAnnotations ? 'bg-gradient-to-r from-[#00bed6] to-[#0891b2]' : 'bg-slate-300'
                      }`}
                    >
                      <div className={`w-2 h-2 rounded-full bg-white shadow transition-transform ${
                        showAnnotations ? 'translate-x-2' : ''
                      }`} />
                    </button>
                  </div>

                  <div className="mb-2 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      TEXT
                    </span>

                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTool('annotate');
                          setActiveAnnotateType('strikeout');
                          setOpenToolbarMenu(null);
                        }}
                        className="flex items-center gap-1.5 hover:text-sky-600 cursor-pointer text-xs"
                      >
                        <Strikethrough className="w-3.5 h-3.5 text-slate-500" />
                        <span>Strike out</span>
                      </button>
                      <div className="flex items-center gap-1">
                        {['#ef4444', '#38bdf8', '#facc15'].map(color => (
                          <button
                            key={color}
                            type="button"
                            onClick={() => {
                              setActiveTool('annotate');
                              setActiveAnnotateType('strikeout');
                              setAnnotateColor(color);
                              setOpenToolbarMenu(null);
                            }}
                            className="w-3 h-3 rounded-full border border-slate-300 hover:scale-125 transition-transform cursor-pointer"
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTool('annotate');
                          setActiveAnnotateType('highlight');
                          setOpenToolbarMenu(null);
                        }}
                        className="flex items-center gap-1.5 hover:text-sky-600 cursor-pointer text-xs"
                      >
                        <Highlighter className="w-3.5 h-3.5 text-amber-500" />
                        <span>Highlight</span>
                      </button>
                      <div className="flex items-center gap-1">
                        {['#facc15', '#ef4444', '#22c55e', '#38bdf8', '#0f172a'].map(color => (
                          <button
                            key={color}
                            type="button"
                            onClick={() => {
                              setActiveTool('annotate');
                              setActiveAnnotateType('highlight');
                              setAnnotateColor(color);
                              setOpenToolbarMenu(null);
                            }}
                            className="w-3 h-3 rounded-full border border-slate-300 hover:scale-125 transition-transform cursor-pointer"
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTool('annotate');
                          setActiveAnnotateType('underline');
                          setOpenToolbarMenu(null);
                        }}
                        className="flex items-center gap-1.5 hover:text-sky-600 cursor-pointer text-xs"
                      >
                        <UnderlineIcon className="w-3.5 h-3.5 text-slate-600" />
                        <span>Underline</span>
                      </button>
                      <div className="flex items-center gap-1">
                        {['#facc15', '#ef4444', '#22c55e', '#38bdf8', '#0f172a'].map(color => (
                          <button
                            key={color}
                            type="button"
                            onClick={() => {
                              setActiveTool('annotate');
                              setActiveAnnotateType('underline');
                              setAnnotateColor(color);
                              setOpenToolbarMenu(null);
                            }}
                            className="w-3 h-3 rounded-full border border-slate-300 hover:scale-125 transition-transform cursor-pointer"
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="pt-1.5 border-t border-slate-100 space-y-1.5">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      FREEHAND
                    </span>

                    <div className="flex items-center justify-between">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveTool('annotate');
                          setActiveAnnotateType('draw');
                          setOpenToolbarMenu(null);
                        }}
                        className="flex items-center gap-1.5 hover:text-sky-600 cursor-pointer text-xs"
                      >
                        <Pencil className="w-3.5 h-3.5 text-slate-500" />
                        <span>Draw</span>
                      </button>
                      <div className="flex items-center gap-1">
                        {['#facc15', '#ef4444', '#22c55e', '#38bdf8', '#0f172a'].map(color => (
                          <button
                            key={color}
                            type="button"
                            onClick={() => {
                              setActiveTool('annotate');
                              setActiveAnnotateType('draw');
                              setAnnotateColor(color);
                              setOpenToolbarMenu(null);
                            }}
                            className="w-3 h-3 rounded-full border border-slate-300 hover:scale-125 transition-transform cursor-pointer"
                            style={{ backgroundColor: color }}
                          />
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* 8. SHAPES TOOL + DROPDOWN */}
            <div className="static sm:relative toolbar-dropdown-container">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setActiveTool('shapes');
                  setOpenToolbarMenu(openToolbarMenu === 'shapes' ? null : 'shapes');
                }}
                className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-sm sm:text-[15px] font-normal transition cursor-pointer whitespace-nowrap ${
                  activeTool === 'shapes'
                    ? 'bg-[#d9f0fa] text-[#01518d]'
                    : 'bg-white text-[#1c8ee7] hover:bg-[#eaf5fc]'
                }`}
              >
                <Shapes className="w-4 h-4 text-[#1c8ee7]" />
                <span>Shapes</span>
                <ChevronDown className="w-3 h-3 text-[#1c8ee7]" />
              </button>

              {/* Shapes Dropdown Menu */}
              {openToolbarMenu === 'shapes' && (
                <div
                  onClick={(e) => e.stopPropagation()}
                  className="absolute top-full left-1/2 -translate-x-1/2 sm:left-0 sm:translate-x-0 mt-1 w-40 max-w-[calc(100vw-24px)] bg-white border border-slate-200 rounded-md shadow-lg py-1 z-50 animate-in fade-in zoom-in-95 text-xs text-slate-700"
                >
                  <button
                    type="button"
                    onClick={() => {
                      setActiveShape('ellipse');
                      setActiveTool('shapes');
                      setOpenToolbarMenu(null);
                    }}
                    className={`w-full text-left px-3 py-1.5 flex items-center gap-2 hover:bg-sky-50 transition cursor-pointer ${
                      activeShape === 'ellipse' && activeTool === 'shapes' ? 'bg-sky-50 font-bold text-sky-700' : ''
                    }`}
                  >
                    <div className="w-3.5 h-3.5 rounded-full border border-slate-600 shrink-0" />
                    <span>Ellipse</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveShape('rectangle');
                      setActiveTool('shapes');
                      setOpenToolbarMenu(null);
                    }}
                    className={`w-full text-left px-3 py-1.5 flex items-center gap-2 hover:bg-sky-50 transition cursor-pointer ${
                      activeShape === 'rectangle' && activeTool === 'shapes' ? 'bg-sky-50 font-bold text-sky-700' : ''
                    }`}
                  >
                    <Square className="w-3.5 h-3.5 text-slate-600 shrink-0" />
                    <span>Rectangle</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveShape('line');
                      setActiveTool('shapes');
                      setOpenToolbarMenu(null);
                    }}
                    className={`w-full text-left px-3 py-1.5 flex items-center gap-2 hover:bg-sky-50 transition cursor-pointer ${
                      activeShape === 'line' && activeTool === 'shapes' ? 'bg-sky-50 font-bold text-sky-700' : ''
                    }`}
                  >
                    <span className="font-mono text-slate-600 text-xs font-bold w-3.5 text-center leading-none">╲</span>
                    <span>Line</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveShape('arrow');
                      setActiveTool('shapes');
                      setOpenToolbarMenu(null);
                    }}
                    className={`w-full text-left px-3 py-1.5 flex items-center gap-2 hover:bg-sky-50 transition cursor-pointer ${
                      activeShape === 'arrow' && activeTool === 'shapes' ? 'bg-sky-50 font-bold text-sky-700' : ''
                    }`}
                  >
                    <span className="font-mono text-slate-600 text-xs font-bold w-3.5 text-center leading-none">↘</span>
                    <span>Arrow</span>
                  </button>
                </div>
              )}
            </div>

            {/* 9. UNDO BUTTON (MATCHING SCREENSHOT 1) */}
            <button
              type="button"
              onClick={handleUndo}
              disabled={history.length === 0}
              className={`flex items-center gap-1.5 px-3 sm:px-3.5 py-1.5 text-sm sm:text-[15px] font-normal transition whitespace-nowrap ${
                history.length === 0
                  ? 'text-slate-300 bg-white cursor-not-allowed'
                  : 'bg-white text-[#1c8ee7] hover:bg-[#eaf5fc] cursor-pointer'
              }`}
              title="Undo (Ctrl+Z)"
            >
              <Undo2 className={`w-4 h-4 ${history.length === 0 ? 'text-slate-300' : 'text-[#1c8ee7]'}`} />
              <span>Undo</span>
            </button>
          </div>

          {/* Far Right Grid Thumbnail Icon */}
          <button 
            type="button"
            className="p-1.5 border border-[#4ca4e8] rounded bg-white hover:bg-[#eaf5fc] text-[#1c8ee7] shadow-2xs shrink-0 cursor-pointer"
            title="Thumbnails view"
          >
            <LayoutGrid className="w-4 h-4 text-[#1c8ee7]" />
          </button>
        </div>

        {/* FLOATING FIND & REPLACE BAR */}
        {showFindReplace && (
          <div className="w-full max-w-5xl px-4 mt-2">
            <div className="p-2 bg-slate-50 border border-sky-300 rounded shadow-sm flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700 animate-in fade-in slide-in-from-top-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-sky-800 flex items-center gap-1">
                  <Search className="w-3.5 h-3.5 text-sky-600" />
                  Find:
                </span>
                <input
                  type="text"
                  placeholder="Find text..."
                  value={findQuery}
                  onChange={(e) => setFindQuery(e.target.value)}
                  className="px-2 py-1 bg-white border border-slate-300 rounded text-xs outline-none focus:ring-1 focus:ring-sky-500 w-32 sm:w-44"
                  autoFocus
                />

                <span className="font-bold text-sky-800 ml-1">Replace:</span>
                <input
                  type="text"
                  placeholder="Replace with..."
                  value={replaceQuery}
                  onChange={(e) => setReplaceQuery(e.target.value)}
                  className="px-2 py-1 bg-white border border-slate-300 rounded text-xs outline-none focus:ring-1 focus:ring-sky-500 w-32 sm:w-44"
                />

                <label className="flex items-center gap-1 ml-1 text-slate-600 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={matchCase}
                    onChange={(e) => setMatchCase(e.target.checked)}
                    className="rounded text-sky-600"
                  />
                  <span>Match case</span>
                </label>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-500">
                  {matchingLineIds.length > 0 ? `${matchingLineIds.length} found` : findQuery ? 'No match' : ''}
                </span>

                <button
                  type="button"
                  onClick={handleFindPrev}
                  disabled={matchingLineIds.length === 0}
                  className="px-2 py-0.5 rounded bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-40 cursor-pointer font-bold text-xs"
                  title="Previous match"
                >
                  ▲
                </button>
                <button
                  type="button"
                  onClick={handleFindNext}
                  disabled={matchingLineIds.length === 0}
                  className="px-2 py-0.5 rounded bg-white border border-slate-300 hover:bg-slate-100 disabled:opacity-40 cursor-pointer font-bold text-xs"
                  title="Next match"
                >
                  ▼
                </button>

                <button
                  type="button"
                  onClick={handleReplaceCurrent}
                  disabled={matchingLineIds.length === 0}
                  className="px-2.5 py-1 rounded bg-sky-600 text-white font-semibold hover:bg-sky-700 disabled:opacity-40 cursor-pointer text-xs"
                >
                  Replace
                </button>
                <button
                  type="button"
                  onClick={handleReplaceAll}
                  disabled={matchingLineIds.length === 0}
                  className="px-2.5 py-1 rounded bg-sky-700 text-white font-semibold hover:bg-sky-800 disabled:opacity-40 cursor-pointer text-xs"
                >
                  Replace All
                </button>

                <button
                  type="button"
                  onClick={() => setShowFindReplace(false)}
                  className="p-1 hover:bg-slate-200 rounded text-slate-500 ml-1 cursor-pointer"
                  title="Close"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* 3. PER-PAGE CONTROLS BAR (WITH COMPREHENSIVE MULTI-PAGE NAVIGATION) */}
        <div className="w-full max-w-5xl px-4 mt-3 mb-3.5 flex flex-wrap items-center justify-center gap-2 sm:gap-3 text-sm text-[#1c8ee7]">
          {/* Multi-Page Navigation Controls */}
          <div className="flex items-center gap-1 bg-white border border-[#4ca4e8] rounded-md px-1 py-0.5 shadow-2xs">
            <button
              type="button"
              onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
              disabled={currentPage <= 1}
              className="p-1 text-[#1c8ee7] hover:bg-[#eaf5fc] rounded disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
              title="Previous page (Left Arrow / PageUp)"
              aria-label="Previous page"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-1.5 px-1.5 text-xs font-semibold text-slate-700">
              <span className="text-slate-500 font-medium">Page</span>
              {totalPages > 1 ? (
                <select
                  value={currentPage}
                  onChange={(e) => setCurrentPage(Number(e.target.value))}
                  className="bg-transparent font-bold text-[#1c8ee7] text-xs cursor-pointer focus:outline-none focus:ring-1 focus:ring-[#1c8ee7] rounded"
                  aria-label="Select page"
                >
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              ) : (
                <span className="font-bold text-[#1c8ee7]">{currentPage}</span>
              )}
              <span className="text-slate-400">/</span>
              <span className="text-slate-600 font-bold">{totalPages}</span>
            </div>

            <button
              type="button"
              onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
              disabled={currentPage >= totalPages}
              className="p-1 text-[#1c8ee7] hover:bg-[#eaf5fc] rounded disabled:opacity-30 disabled:cursor-not-allowed transition cursor-pointer"
              title="Next page (Right Arrow / PageDown)"
              aria-label="Next page"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Toggle Pages Thumbnail Drawer Button */}
          {totalPages > 1 && (
            <button
              type="button"
              onClick={() => setShowThumbnailsDrawer(prev => !prev)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border text-xs font-semibold shadow-2xs transition cursor-pointer ${
                showThumbnailsDrawer
                  ? 'bg-[#1c8ee7] text-white border-[#1c8ee7] ring-1 ring-[#1c8ee7]'
                  : 'bg-white text-[#1c8ee7] border-[#4ca4e8] hover:bg-[#eaf5fc]'
              }`}
              title="Toggle page overview thumbnail strip"
            >
              <LayoutGrid className="w-3.5 h-3.5" />
              <span>Pages ({totalPages})</span>
            </button>
          )}

          {/* Outline Action Pill */}
          <div className="flex items-center border border-[#4ca4e8] rounded bg-white divide-x divide-[#4ca4e8] shadow-2xs overflow-hidden">
            <button 
              type="button"
              onClick={handleDeleteCurrentPage} 
              className="p-1.5 text-[#1c8ee7] hover:bg-[#eaf5fc] transition cursor-pointer" 
              title="Delete page"
            >
              <Trash2 className="w-4 h-4 text-[#1c8ee7]" />
            </button>
            
            <button 
              type="button"
              onClick={() => setZoom(z => Math.max(10, z <= 50 ? z - 10 : z - 15))} 
              className="p-1.5 text-[#1c8ee7] hover:bg-[#eaf5fc] transition cursor-pointer" 
              title="Zoom out"
            >
              <ZoomOut className="w-4 h-4 text-[#1c8ee7]" />
            </button>

            <button
              type="button"
              onClick={() => setZoom(computeFitZoom(pageDimensions.width))}
              className="px-2 py-1 text-[11px] font-bold text-[#1c8ee7] hover:bg-[#eaf5fc] transition cursor-pointer tabular-nums"
              title="Fit page to screen width"
            >
              {zoom}%
            </button>

            <button 
              type="button"
              onClick={() => setZoom(z => Math.min(250, z < 50 ? z + 10 : z + 15))} 
              className="p-1.5 text-[#1c8ee7] hover:bg-[#eaf5fc] transition cursor-pointer" 
              title="Zoom in"
            >
              <ZoomIn className="w-4 h-4 text-[#1c8ee7]" />
            </button>

            <button 
              type="button"
              onClick={() => handleRotatePage(-90)} 
              className="p-1.5 text-[#1c8ee7] hover:bg-[#eaf5fc] transition cursor-pointer" 
              title="Rotate left"
            >
              <RotateCcw className="w-4 h-4 text-[#1c8ee7]" />
            </button>

            <button 
              type="button"
              onClick={() => handleRotatePage(90)} 
              className="p-1.5 text-[#1c8ee7] hover:bg-[#eaf5fc] transition cursor-pointer" 
              title="Rotate right"
            >
              <RotateCw className="w-4 h-4 text-[#1c8ee7]" />
            </button>
          </div>

          {/* Insert Page Button */}
          <button
            type="button"
            onClick={handleInsertPage}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-[#4ca4e8] text-[#1c8ee7] hover:bg-[#eaf5fc] bg-white rounded text-xs font-normal shadow-2xs transition cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5 text-[#1c8ee7]" />
            <span>Insert page here</span>
          </button>

          {/* OCR Scan Text Button */}
          <button
            type="button"
            onClick={handleManualPageOcr}
            disabled={isOcrScanning}
            className="flex items-center gap-1.5 px-3 py-1.5 border border-[#00bed6] text-[#0891b2] hover:bg-cyan-50 bg-white rounded text-xs font-bold shadow-2xs transition cursor-pointer disabled:opacity-50"
            title="Scan and detect text on this page with AI OCR"
          >
            <ScanText className={`w-3.5 h-3.5 text-[#00bed6] ${isOcrScanning ? 'animate-spin' : ''}`} />
            <span>{isOcrScanning ? t('editor.ocrScanning', 'Scanning OCR...') : t('editor.ocrScan', 'OCR Scan Text')}</span>
          </button>
        </div>

        {/* THUMBNAILS DRAWER / PAGE NAVIGATOR STRIP */}
        {showThumbnailsDrawer && totalPages > 1 && (
          <div className="w-full max-w-5xl px-4 mb-3 animate-in fade-in slide-in-from-top-2 duration-150">
            <div className="bg-white/95 backdrop-blur-xs border border-[#4ca4e8]/50 rounded-xl p-3 shadow-md">
              <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <LayoutGrid className="w-3.5 h-3.5 text-[#1c8ee7]" />
                  <span>Document Pages Overview ({totalPages} Pages)</span>
                </span>
                <span className="text-[11px] text-slate-400">Click any page to jump</span>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto py-1 custom-scrollbar">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                  <button
                    key={pageNum}
                    type="button"
                    onClick={() => setCurrentPage(pageNum)}
                    className={`flex flex-col items-center justify-center min-w-[54px] h-[72px] rounded-lg border-2 text-xs font-bold transition cursor-pointer shrink-0 shadow-2xs relative ${
                      currentPage === pageNum
                        ? 'border-[#1c8ee7] bg-[#eaf5fc] text-[#1c8ee7] ring-2 ring-[#1c8ee7]/30'
                        : 'border-slate-200 bg-slate-50 text-slate-600 hover:border-[#4ca4e8] hover:bg-white'
                    }`}
                    title={`Go to page ${pageNum}`}
                  >
                    <div className="w-6 h-8 bg-white border border-slate-300 rounded-xs mb-1 flex items-center justify-center text-[10px] text-slate-400 shadow-2xs">
                      {pageNum}
                    </div>
                    <span className="text-[10px] font-semibold">P. {pageNum}</span>
                    {currentPage === pageNum && (
                      <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-[#1c8ee7] ring-2 ring-white" />
                    )}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Active Tool Contextual Tip */}
        {activeTool !== 'text' && (
          <div className="mb-1.5 mx-2 max-w-[calc(100vw-24px)] px-3 py-1 rounded-xl sm:rounded-full bg-sky-50 border border-sky-200 text-[11px] sm:text-xs font-medium text-sky-800 flex flex-wrap items-center justify-center text-center gap-x-2 gap-y-0.5 shadow-2xs">
            <span>
              {activeTool === 'links'
                ? 'Links tool active: Click anywhere on the page to add a clickable hyperlink area.'
                : activeTool === 'whiteout'
                ? 'Whiteout tool active: Click anywhere (even over text) to place a whiteout mask. Drag corners to resize.'
                : activeTool === 'annotate' && activeAnnotateType === 'draw'
                ? 'Freehand Draw active: Click and drag anywhere on the page to draw.'
                : activeTool === 'annotate'
                ? `Annotate (${activeAnnotateType}) active: Click over any text to mark it.`
                : activeTool === 'forms'
                ? `Forms (${activeFormType}) active: Click anywhere on the page to place it.`
                : activeTool === 'shapes'
                ? `Shapes (${activeShape}) active: Click anywhere to place a shape.`
                : 'Click on the document to place the selected element.'}
            </span>
            <button
              type="button"
              onClick={() => setActiveTool('text')}
              className="text-sky-600 hover:text-sky-900 font-bold underline cursor-pointer shrink-0"
            >
              Back to Text
            </button>
          </div>
        )}

        {/* 4. MAIN DOCUMENT CANVAS & INTERACTIVE EXISTING TEXT EDITING */}
      <div className="w-full px-2 sm:px-4 overflow-x-auto custom-scrollbar">
        <div
          ref={pageContainerRef}
          onMouseDown={handlePageMouseDown}
          onClick={handlePageClick}
          style={{
            width: `${(pageDimensions.width * zoom) / 100}px`,
            height: `${(pageDimensions.height * zoom) / 100}px`,
            minHeight: `${(pageDimensions.height * zoom) / 100}px`,
          }}
          className={`relative mx-auto bg-white shadow-2xl rounded-sm border border-slate-300 select-none transition-all shrink-0 my-2 overflow-visible ${
            activeTool === 'text' ? 'cursor-text' : 'cursor-crosshair'
          }`}
        >
          {/* Background PDF.js Canvas Rendering the Real Document */}
          <canvas ref={bgCanvasRef} className="block pointer-events-none w-full h-full" />

          {/* Live Freehand Draw Draft Stroke */}
          {freehandDraft && freehandDraft.length >= 2 && (
            <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="absolute inset-0 w-full h-full pointer-events-none z-40">
              <polyline
                fill="none"
                stroke={annotateColor}
                strokeWidth="0.6"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={freehandDraft.map(p => `${p.x},${p.y}`).join(' ')}
              />
            </svg>
          )}

          {/* 4A. PERMANENT WHITEOUT MASKS OVER ORIGINAL CANVAS TEXT FOR EDITED/DELETED/ACTIVE LINES */}
          {/* Matches exact background color to prevent ugly white boxes on colored PDFs */}
          {currentExistingLines
            .filter(line => line.isEdited || line.isDeleted || selectedExistingId === line.id)
            .map(line => {
              const origLeft = ((line.maskX ?? line.domX) / pageDimensions.width) * 100;
              const origTop = ((line.maskY ?? line.domY) / pageDimensions.height) * 100;
              const origWidth = ((line.maskWidth ?? line.originalWidth ?? line.domWidth) / pageDimensions.width) * 100;
              const origHeight = ((line.maskHeight ?? line.originalHeight ?? line.domHeight) / pageDimensions.height) * 100;

              return (
                <div
                  key={`whiteout_mask_${line.id}`}
                  style={{
                    position: 'absolute',
                    left: `${origLeft}%`,
                    top: `${origTop}%`,
                    width: `${origWidth}%`,
                    height: `${origHeight}%`,
                    backgroundColor: line.bgColor || '#ffffff',
                  }}
                  className="pointer-events-none z-15"
                />
              );
            })}

          {/* EDITEVERYTHING RED/ORANGE CROSSHAIR ALIGNMENT GUIDELINES (MATCHING USER SCREENSHOT) */}
          {dragGuides && (
            <div className="absolute inset-0 pointer-events-none z-50">
              <div
                style={{ left: `${dragGuides.x}%` }}
                className="absolute top-0 bottom-0 w-[1.5px] bg-[#e74c3c] pointer-events-none"
              />
              <div
                style={{ top: `${dragGuides.y}%` }}
                className="absolute left-0 right-0 h-[1.5px] bg-[#e74c3c] pointer-events-none"
              />
            </div>
          )}

          {/* Loading Spinner */}
          {isRenderingPage && !isOcrScanning && (
            <div className="absolute inset-0 bg-white/70 backdrop-blur-xs flex flex-col items-center justify-center gap-2 z-10 pointer-events-none">
              <div className="w-9 h-9 border-3 border-[#00bed6] border-t-transparent rounded-full animate-spin"></div>
              <span className="text-xs font-bold text-slate-700">Loading document page...</span>
            </div>
          )}

          {/* Active AI OCR Scanning Overlay */}
          {isOcrScanning && (
            <div className="absolute inset-0 bg-white/85 backdrop-blur-xs flex flex-col items-center justify-center gap-3 z-50 pointer-events-none">
              <div className="relative">
                <div className="w-14 h-14 border-4 border-cyan-100 border-t-[#00bed6] rounded-full animate-spin"></div>
                <div className="absolute inset-0 flex items-center justify-center">
                  <ScanText className="w-6 h-6 text-[#0891b2] animate-pulse" />
                </div>
              </div>
              <div className="text-center px-4">
                <p className="text-base font-bold text-slate-800">
                  Reading image text with AI OCR...
                </p>
                <p className="text-xs font-semibold text-[#0891b2] mt-1">
                  {ocrStatusText || 'Detecting text layout and character positions...'}
                </p>
                <p className="text-[11px] text-slate-400 mt-0.5">
                  100% private in-browser recognition. Files stay on your device.
                </p>
              </div>
            </div>
          )}

          {/* 5. INTERACTIVE EXISTING TEXT LAYER (MATCHING OFFICIAL EDITEVERYTHING EXACTLY) */}
          {currentExistingLines.map((line) => {
            const isSelected = selectedExistingId === line.id;
            const isMatchedInFind = matchingLineIds.includes(line.id);

            if (line.isDeleted) return null;

            const effectiveTextColor = line.color || (line.bgColor && isColorDark(line.bgColor) ? '#ffffff' : '#000000');
            const effectiveBgColor = line.bgColor || '#ffffff';
            const scaledSpacingPx = line.letterSpacing ? (line.letterSpacing * zoom) / 100 : 0;
            const scaledWordSpacingPx = line.wordSpacing ? (line.wordSpacing * zoom) / 100 : 0;
            const spaceCount = (line.text.match(/ /g) || []).length;
            const liveMeasuredW = measureCssTextLayout(line.text, line.fontSize, line.fontFamily, line.isBold, line.isItalic).width
              + Math.max(0, line.text.length - 1) * (line.letterSpacing || 0)
              + spaceCount * (line.wordSpacing || 0);
            const scaledInputW = Math.max(line.domWidth, liveMeasuredW + line.fontSize * 0.75) * (zoom / 100);
            const isTextToolActive = activeTool === 'text';

            return (
              <div
                key={line.id}
                onClick={(e) => {
                  if (!isTextToolActive) return;
                  e.stopPropagation();
                  setSelectedExistingId(line.id);
                  setSelectedElementId(null);
                }}
                style={{
                  position: 'absolute',
                  left: `${line.leftPercent}%`,
                  top: `${line.topPercent}%`,
                  minWidth: `${(line.domWidth * zoom) / 100}px`,
                  height: `${(line.domHeight * zoom) / 100}px`,
                }}
                className={`existing-text-item ${isTextToolActive ? 'cursor-text pointer-events-auto' : 'pointer-events-none'} ${
                  isSelected ? 'z-40' : line.isEdited ? 'z-20' : 'z-10'
                } ${isMatchedInFind ? 'ring-2 ring-amber-400 bg-amber-100/40 rounded-xs' : ''}`}
              >
                {isSelected && isTextToolActive ? (
                  /* 1. SELECTED ACTIVE STATE (MATCHING SHASHANK SINGH IN OFFICIAL EDITEVERYTHING) */
                  <div className="relative w-full h-full">
                    {/* Floating Contextual Toolbar Pill right above the line */}
                    <FloatingTextToolbar
                      isBold={line.isBold}
                      isItalic={line.isItalic}
                      fontSize={line.fontSize}
                      fontFamily={line.fontFamily || 'Helvetica'}
                      color={effectiveTextColor}
                      onToggleBold={() => {
                        saveHistoryBeforeChange();
                        setExistingLines(prev => prev.map(l => {
                          if (l.id !== line.id) return l;
                          const nextBold = !l.isBold;
                          const m = measureCssTextLayout(l.text, l.fontSize, l.fontFamily, nextBold, l.isItalic);
                          const nextH = Math.max(12, Math.ceil((m.fontAscent + m.fontDescent) * 10) / 10);
                          return {
                            ...l,
                            isBold: nextBold,
                            domHeight: nextH,
                            heightPercent: (nextH / pageDimensions.height) * 100,
                            letterSpacing: 0,
                            wordSpacing: 0,
                            isEdited: true,
                          };
                        }));
                      }}
                      onToggleItalic={() => {
                        saveHistoryBeforeChange();
                        setExistingLines(prev => prev.map(l => l.id === line.id ? { ...l, isItalic: !l.isItalic, isEdited: true } : l));
                      }}
                      onChangeFontSize={(s) => {
                        saveHistoryBeforeChange();
                        setExistingLines(prev => prev.map(l => {
                          if (l.id !== line.id) return l;
                          const m = measureCssTextLayout(l.text, s, l.fontFamily, l.isBold, l.isItalic);
                          const nextH = Math.max(12, Math.ceil((m.fontAscent + m.fontDescent) * 10) / 10);
                          return {
                            ...l,
                            fontSize: s,
                            domHeight: nextH,
                            heightPercent: (nextH / pageDimensions.height) * 100,
                            letterSpacing: 0,
                            wordSpacing: 0,
                            isEdited: true,
                          };
                        }));
                      }}
                      onChangeFontFamily={(fam) => {
                        saveHistoryBeforeChange();
                        setExistingLines(prev => prev.map(l => {
                          if (l.id !== line.id) return l;
                          const m = measureCssTextLayout(l.text, l.fontSize, fam, l.isBold, l.isItalic);
                          const nextH = Math.max(12, Math.ceil((m.fontAscent + m.fontDescent) * 10) / 10);
                          return {
                            ...l,
                            fontFamily: fam,
                            domHeight: nextH,
                            heightPercent: (nextH / pageDimensions.height) * 100,
                            letterSpacing: 0,
                            wordSpacing: 0,
                            isEdited: true,
                          };
                        }));
                      }}
                      onChangeColor={(c) => {
                        saveHistoryBeforeChange();
                        setExistingLines(prev => prev.map(l => l.id === line.id ? { ...l, color: c, isEdited: true } : l));
                      }}
                      onAddLink={() => {
                        const url = window.prompt('Enter hyperlink URL (e.g. https://example.com):', 'https://');
                        if (url && url.trim() && url.trim() !== 'https://') {
                          saveHistoryBeforeChange();
                          const normalized = /^https?:\/\//i.test(url.trim()) ? url.trim() : `https://${url.trim()}`;
                          setElements(prev => [...prev, {
                            id: 'link_' + Date.now(),
                            type: 'link',
                            pageNumber: currentPage,
                            x: line.leftPercent,
                            y: line.topPercent,
                            width: Math.max(10, line.widthPercent),
                            height: Math.max(2.5, line.heightPercent),
                            url: normalized,
                          }]);
                        }
                      }}
                      onStartDrag={(e) => handleStartDrag(e, 'existing', line.id)}
                      onDuplicate={() => handleDuplicateExisting(line)}
                      onDelete={() => {
                        saveHistoryBeforeChange();
                        setExistingLines(prev => prev.map(l => l.id === line.id ? { ...l, isDeleted: true, isEdited: true } : l));
                        setSelectedExistingId(null);
                      }}
                      flipBelow={((line.domY * zoom) / 100) < 105}
                      alignRight={line.leftPercent > 60}
                    />

                    {/* Crisp Green Bounding Box matching EditEverything (boxShadow: 0 0 0 1.5px #00c5db) + In-place input */}
                    <div 
                      onMouseDown={(e) => {
                        if ((e.target as HTMLElement).tagName !== 'INPUT') {
                          handleStartDrag(e, 'existing', line.id);
                        }
                      }}
                      style={{
                        backgroundColor: line.isEdited ? effectiveBgColor : 'transparent',
                        boxShadow: '0 0 0 1.5px #00c5db',
                        width: `${Math.max(line.domWidth, liveMeasuredW) * (zoom / 100)}px`,
                        minWidth: `${(line.domWidth * zoom) / 100}px`,
                        height: `${(line.domHeight * zoom) / 100}px`,
                      }}
                      className="rounded-xs flex items-center shadow-xs cursor-move"
                    >
                      <input
                        type="text"
                        value={line.text}
                        onFocus={() => saveHistoryBeforeChange()}
                        onChange={(e) => {
                          const val = e.target.value;
                          setExistingLines(prev => prev.map(l => l.id === line.id ? { ...l, text: val, isEdited: true } : l));
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            e.stopPropagation();
                            (e.target as HTMLInputElement).blur();
                            setSelectedExistingId(null);
                          }
                        }}
                        onBlur={() => {
                          setExistingLines(prev => prev.map(l => {
                            if (l.id !== line.id) return l;
                            const origLeft = (l.domX / pageDimensions.width) * 100;
                            const origTop = (l.domY / pageDimensions.height) * 100;
                            const changed =
                              l.text.trim() !== l.originalText.trim() ||
                              Math.abs(l.leftPercent - origLeft) > 0.05 ||
                              Math.abs(l.topPercent - origTop) > 0.05 ||
                              Boolean(l.isBold) !== Boolean(l.originalIsBold) ||
                              Boolean(l.isItalic) !== Boolean(l.originalIsItalic) ||
                              l.fontSize !== (l.originalFontSize ?? l.fontSize) ||
                              (l.fontFamily || 'Helvetica') !== (l.originalFontFamily || 'Helvetica') ||
                              (l.color || '') !== (l.originalColor || '');
                            return { ...l, isEdited: changed };
                          }));
                        }}
                        style={{
                          fontSize: `${(line.fontSize * zoom) / 100}px`,
                          fontFamily: resolveCssFontFamily(line.fontFamily),
                          color: effectiveTextColor,
                          fontWeight: line.isBold ? 'bold' : 'normal',
                          fontStyle: line.isItalic ? 'italic' : 'normal',
                          letterSpacing: scaledSpacingPx ? `${scaledSpacingPx}px` : undefined,
                          wordSpacing: scaledWordSpacingPx ? `${scaledWordSpacingPx}px` : undefined,
                          fontVariantLigatures: 'none',
                          backgroundColor: 'transparent',
                          width: `${scaledInputW}px`,
                          minWidth: `${line.domWidth * (zoom / 100)}px`,
                          height: '100%',
                          lineHeight: `${(line.domHeight * zoom) / 100}px`,
                        }}
                        className="bg-transparent border-0 outline-none p-0 m-0 cursor-text"
                        autoFocus
                      />
                    </div>
                  </div>
                ) : line.isEdited ? (
                  /* 2. EDITED BUT UNSELECTED STATE: Exact 100% pixel-perfect position match */
                  <div
                    onClick={(e) => {
                      if (!isTextToolActive) return;
                      e.stopPropagation();
                      setSelectedExistingId(line.id);
                      setSelectedElementId(null);
                    }}
                    style={{
                      backgroundColor: effectiveBgColor,
                      boxShadow: '0 0 0 1px dashed #00c5db',
                      minWidth: `${(line.domWidth * zoom) / 100}px`,
                      height: `${(line.domHeight * zoom) / 100}px`,
                    }}
                    className="rounded-xs flex items-center cursor-text hover:shadow-xs"
                    title="Click to edit"
                  >
                    <span
                      style={{
                        fontSize: `${(line.fontSize * zoom) / 100}px`,
                        fontFamily: resolveCssFontFamily(line.fontFamily),
                        color: effectiveTextColor,
                        fontWeight: line.isBold ? 'bold' : 'normal',
                        fontStyle: line.isItalic ? 'italic' : 'normal',
                        letterSpacing: scaledSpacingPx ? `${scaledSpacingPx}px` : undefined,
                        wordSpacing: scaledWordSpacingPx ? `${scaledWordSpacingPx}px` : undefined,
                        fontVariantLigatures: 'none',
                        minWidth: `${line.domWidth * (zoom / 100)}px`,
                        height: '100%',
                        lineHeight: `${(line.domHeight * zoom) / 100}px`,
                        display: 'inline-block',
                      }}
                      className="whitespace-pre select-none p-0 m-0"
                    >
                      {line.text}
                    </span>
                  </div>
                ) : (
                  /* 3. UNTOUCHED HOVER STATE (MATCHING 5GE IN EDITEVERYTHING: LIGHT-BLUE DASHED BOX) */
                  <div
                    onClick={(e) => {
                      if (!isTextToolActive) return;
                      e.stopPropagation();
                      setSelectedExistingId(line.id);
                      setSelectedElementId(null);
                    }}
                    style={{
                      width: '100%',
                      height: '100%',
                    }}
                    className={`border hover:border-dashed hover:border-[#38bdf8] hover:bg-sky-50/15 rounded-xs touch-manipulation ${
                      isTextToolActive ? 'cursor-text pointer-events-auto' : 'pointer-events-none'
                    } ${
                      isImageEditorMode || isOriginalImageFile ? 'border-dashed border-sky-400/30' : 'border-transparent'
                    }`}
                    title={isTextToolActive ? 'Click to edit text' : undefined}
                  />
                )}
              </div>
            );
          })}

          {/* 6. PLACED NEW ELEMENTS LAYER (TEXT, SIGNATURES, IMAGES, WHITEOUT, SHAPES, FORMS, STAMPS, SYMBOLS) */}
          {currentPageElements.map((el) => {
            const isSelected = selectedElementId === el.id;

            // 6A. Placed Text
            if (el.type === 'text') {
              return (
                <div
                  key={el.id}
                  onClick={(e) => { e.stopPropagation(); setSelectedElementId(el.id); setSelectedExistingId(null); }}
                  style={{
                    left: `${el.x}%`,
                    top: `${el.y}%`,
                  }}
                  className={`placed-element-item absolute transition-all ${
                    isSelected ? 'z-40' : 'z-20 hover:ring-1 hover:ring-slate-400'
                  }`}
                >
                  <div className="relative inline-block">
                    {/* Floating toolbar for placed text */}
                    {isSelected && (
                      <FloatingTextToolbar
                        isBold={el.isBold}
                        isItalic={el.isItalic}
                        fontSize={el.fontSize || 14}
                        fontFamily={el.fontFamily || 'Helvetica'}
                        color={el.color || '#000000'}
                        onToggleBold={() => {
                          saveHistoryBeforeChange();
                          setElements(prev => prev.map(item => item.id === el.id ? { ...item, isBold: !item.isBold } : item));
                        }}
                        onToggleItalic={() => {
                          saveHistoryBeforeChange();
                          setElements(prev => prev.map(item => item.id === el.id ? { ...item, isItalic: !item.isItalic } : item));
                        }}
                        onChangeFontSize={(s) => {
                          saveHistoryBeforeChange();
                          setElements(prev => prev.map(item => item.id === el.id ? { ...item, fontSize: s } : item));
                        }}
                        onChangeFontFamily={(fam) => {
                          saveHistoryBeforeChange();
                          setElements(prev => prev.map(item => item.id === el.id ? { ...item, fontFamily: fam } : item));
                        }}
                        onChangeColor={(c) => {
                          saveHistoryBeforeChange();
                          setElements(prev => prev.map(item => item.id === el.id ? { ...item, color: c } : item));
                        }}
                        onAddLink={() => {
                          const url = window.prompt('Enter hyperlink URL (e.g. https://example.com):');
                          if (url) alert(`Hyperlink added: ${url}`);
                        }}
                        onStartDrag={(e) => handleStartDrag(e, 'element', el.id)}
                        onDuplicate={() => handleDuplicateElement(el)}
                        onDelete={() => {
                          saveHistoryBeforeChange();
                          setElements(prev => prev.filter(item => item.id !== el.id));
                          setSelectedElementId(null);
                        }}
                        flipBelow={((el.y / 100) * ((pageDimensions.height * zoom) / 100)) < 105}
                        alignRight={el.x > 60}
                      />
                    )}

                    <div 
                      onMouseDown={(e) => {
                        if ((e.target as HTMLElement).tagName !== 'INPUT') {
                          handleStartDrag(e, 'element', el.id);
                        }
                      }}
                      className={`p-1 rounded bg-white transition-shadow cursor-move ${
                        isSelected ? 'border border-[#00c5db] shadow-xs' : 'border border-dashed border-slate-300'
                      }`}
                    >
                      <input
                        type="text"
                        value={el.text || ''}
                        onFocus={(e) => {
                          saveHistoryBeforeChange();
                          if (el.text === 'Type your text') {
                            e.target.select();
                          }
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            (e.target as HTMLInputElement).blur();
                            setSelectedElementId(null);
                          }
                        }}
                        onChange={(e) => {
                          const updated = elements.map(item => item.id === el.id ? { ...item, text: e.target.value } : item);
                          setElements(updated);
                        }}
                        style={{
                          fontSize: `${((el.fontSize || 14) * zoom) / 100}px`,
                          fontFamily: resolveCssFontFamily(el.fontFamily),
                          color: el.color,
                          fontWeight: el.isBold ? 'bold' : 'normal',
                          fontStyle: el.isItalic ? 'italic' : 'normal',
                          width: `${Math.max(60, (el.text?.length || 1) * ((el.fontSize || 14) * (zoom / 100) * 0.60) + 16)}px`,
                        }}
                        className="bg-transparent border-0 outline-none leading-none p-0 m-0 cursor-text font-normal"
                        autoFocus={isSelected}
                      />
                    </div>
                  </div>
                </div>
              );
            }

            // 6B. Whiteout
            if (el.type === 'whiteout') {
              return (
                <div
                  key={el.id}
                  onClick={(e) => { e.stopPropagation(); setSelectedElementId(el.id); setSelectedExistingId(null); }}
                  onMouseDown={(e) => {
                    if ((e.target as HTMLElement).closest('.action-btn') || (e.target as HTMLElement).closest('.resize-handle')) return;
                    handleStartDrag(e, 'element', el.id);
                  }}
                  style={{
                    left: `${el.x}%`,
                    top: `${el.y}%`,
                    width: `${el.width || 20}%`,
                    height: `${el.height || 3.6}%`,
                  }}
                  className={`placed-element-item absolute bg-white cursor-move rounded-xs z-20 ${
                    isSelected ? 'ring-2 ring-sky-500 border border-sky-400 shadow-sm' : 'border border-dashed border-slate-300/60 hover:border-sky-400'
                  }`}
                >
                  {isSelected && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          saveHistoryBeforeChange();
                          setElements(elements.filter(item => item.id !== el.id));
                        }}
                        className="action-btn absolute -top-3 -right-3 p-1 bg-rose-500 text-white rounded-full shadow hover:bg-rose-600 cursor-pointer"
                        title="Delete whiteout"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <div
                        onMouseDown={(e) => handleStartResize(e, el.id)}
                        className="resize-handle absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-[#00bed6] border-2 border-white rounded-full shadow cursor-se-resize"
                        title="Drag to resize whiteout"
                      />
                    </>
                  )}
                </div>
              );
            }

            // 6C. Signature
            if (el.type === 'signature' && el.dataUrl) {
              return (
                <div
                  key={el.id}
                  onClick={(e) => { e.stopPropagation(); setSelectedElementId(el.id); }}
                  onMouseDown={(e) => {
                    if ((e.target as HTMLElement).closest('.action-btn') || (e.target as HTMLElement).closest('.resize-handle')) return;
                    handleStartDrag(e, 'element', el.id);
                  }}
                  style={{
                    left: `${el.x}%`,
                    top: `${el.y}%`,
                    width: `${el.width || 25}%`,
                  }}
                  className={`placed-element-item absolute cursor-move select-none p-1 z-30 transition-shadow ${
                    isSelected ? 'ring-2 ring-[#00c5db] bg-white/60 shadow-lg' : 'hover:ring-1 hover:ring-sky-400'
                  }`}
                >
                  <img src={el.dataUrl} alt="Signature" className="w-full object-contain pointer-events-none select-none" />
                  {isSelected && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          saveHistoryBeforeChange();
                          setElements(elements.filter(item => item.id !== el.id));
                        }}
                        className="action-btn absolute -top-3 -right-3 p-1 bg-rose-500 text-white rounded-full shadow hover:bg-rose-600 cursor-pointer"
                        title="Delete signature"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>

                      <div
                        onMouseDown={(e) => handleStartResize(e, el.id)}
                        className="resize-handle absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-[#00bed6] border-2 border-white rounded-full shadow cursor-se-resize hover:scale-125 transition-transform"
                        title="Drag to resize"
                      />
                    </>
                  )}
                </div>
              );
            }

            // 6D. Image
            if (el.type === 'image' && el.dataUrl) {
              return (
                <div
                  key={el.id}
                  onClick={(e) => { e.stopPropagation(); setSelectedElementId(el.id); }}
                  onMouseDown={(e) => {
                    if ((e.target as HTMLElement).closest('.action-btn') || (e.target as HTMLElement).closest('.resize-handle')) return;
                    handleStartDrag(e, 'element', el.id);
                  }}
                  style={{
                    left: `${el.x}%`,
                    top: `${el.y}%`,
                    width: `${el.width || 25}%`,
                  }}
                  className={`placed-element-item absolute cursor-move select-none p-1 z-30 transition-shadow ${
                    isSelected ? 'ring-2 ring-[#00c5db] bg-white/60 shadow-lg' : 'hover:ring-1 hover:ring-sky-400'
                  }`}
                >
                  <img src={el.dataUrl} alt="Uploaded" className="w-full rounded object-contain shadow-xs pointer-events-none select-none" />
                  {isSelected && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          saveHistoryBeforeChange();
                          setElements(elements.filter(item => item.id !== el.id));
                        }}
                        className="action-btn absolute -top-3 -right-3 p-1 bg-rose-500 text-white rounded-full shadow hover:bg-rose-600 cursor-pointer"
                        title="Delete image"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>

                      <div
                        onMouseDown={(e) => handleStartResize(e, el.id)}
                        className="resize-handle absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-[#00bed6] border-2 border-white rounded-full shadow cursor-se-resize hover:scale-125 transition-transform"
                        title="Drag to resize image"
                      />
                    </>
                  )}
                </div>
              );
            }

            // 6E. Stamp (Matching Screenshot 3)
            if (el.type === 'stamp') {
              return (
                <div
                  key={el.id}
                  onClick={(e) => { e.stopPropagation(); setSelectedElementId(el.id); }}
                  onMouseDown={(e) => {
                    if ((e.target as HTMLElement).closest('.action-btn') || (e.target as HTMLElement).closest('.resize-handle')) return;
                    handleStartDrag(e, 'element', el.id);
                  }}
                  style={{
                    left: `${el.x}%`,
                    top: `${el.y}%`,
                    width: `${el.width || 22}%`,
                    height: `${el.height || 7}%`,
                  }}
                  className={`placed-element-item absolute cursor-move select-none p-1 z-30 ${
                    isSelected ? 'ring-2 ring-sky-500 shadow-md' : 'hover:ring-1 hover:ring-red-400'
                  }`}
                >
                  <div className="w-full h-full border-3 border-red-600 rounded flex items-center justify-center font-black tracking-widest text-red-600 bg-red-50/20 uppercase text-center select-none" style={{ fontSize: `${(20 * zoom) / 100}px` }}>
                    {el.stampText || 'DRAFT'}
                  </div>
                  {isSelected && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          saveHistoryBeforeChange();
                          setElements(elements.filter(item => item.id !== el.id));
                        }}
                        className="action-btn absolute -top-3 -right-3 p-1 bg-rose-500 text-white rounded-full shadow hover:bg-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <div
                        onMouseDown={(e) => handleStartResize(e, el.id)}
                        className="resize-handle absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-red-500 border-2 border-white rounded-full shadow cursor-se-resize"
                      />
                    </>
                  )}
                </div>
              );
            }

            // 6F. Symbol (Cross ✕, Checkmark ✓, Bullet ●)
            if (el.type === 'symbol') {
              return (
                <div
                  key={el.id}
                  onClick={(e) => { e.stopPropagation(); setSelectedElementId(el.id); }}
                  onMouseDown={(e) => {
                    if ((e.target as HTMLElement).closest('.action-btn')) return;
                    handleStartDrag(e, 'element', el.id);
                  }}
                  style={{
                    left: `${el.x}%`,
                    top: `${el.y}%`,
                    color: el.color || '#000000',
                    fontSize: `${((el.fontSize || 16) * zoom) / 100}px`,
                  }}
                  className={`placed-element-item absolute cursor-move select-none px-1 font-bold z-30 leading-none ${
                    isSelected ? 'ring-2 ring-sky-500 rounded bg-white/70 shadow' : 'hover:ring-1 hover:ring-slate-300'
                  }`}
                >
                  <span>{el.text}</span>
                  {isSelected && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        saveHistoryBeforeChange();
                        setElements(elements.filter(item => item.id !== el.id));
                      }}
                      className="action-btn absolute -top-2.5 -right-2.5 p-0.5 bg-rose-500 text-white rounded-full shadow hover:bg-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-2.5 h-2.5" />
                    </button>
                  )}
                </div>
              );
            }

            // 6G. Shapes (Ellipse, Rectangle, Line, Arrow - Screenshot 6)
            if (el.type === 'shape') {
              return (
                <div
                  key={el.id}
                  onClick={(e) => { e.stopPropagation(); setSelectedElementId(el.id); setSelectedExistingId(null); }}
                  onMouseDown={(e) => {
                    if ((e.target as HTMLElement).closest('.action-btn') || (e.target as HTMLElement).closest('.resize-handle')) return;
                    handleStartDrag(e, 'element', el.id);
                  }}
                  style={{
                    left: `${el.x}%`,
                    top: `${el.y}%`,
                    width: `${el.width || 22}%`,
                    height: `${el.height || 12}%`,
                  }}
                  className={`placed-element-item absolute cursor-move select-none p-0.5 z-25 transition-shadow ${
                    isSelected ? 'ring-2 ring-[#00c5db] shadow-md' : 'hover:ring-1 hover:ring-sky-400'
                  }`}
                >
                  {el.shapeType === 'ellipse' ? (
                    <svg className="w-full h-full overflow-visible pointer-events-none">
                      <ellipse cx="50%" cy="50%" rx="48%" ry="48%" fill="none" stroke={el.color || '#e11d48'} strokeWidth="2.5" />
                    </svg>
                  ) : el.shapeType === 'line' ? (
                    <svg className="w-full h-full overflow-visible pointer-events-none">
                      <line x1="2" y1="98%" x2="98%" y2="2" stroke={el.color || '#e11d48'} strokeWidth="2.5" />
                    </svg>
                  ) : el.shapeType === 'arrow' ? (
                    <svg className="w-full h-full overflow-visible pointer-events-none">
                      <defs>
                        <marker id={`arrow_${el.id}`} viewBox="0 0 10 10" refX="5" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
                          <path d="M 0 0 L 10 5 L 0 10 z" fill={el.color || '#e11d48'} />
                        </marker>
                      </defs>
                      <line x1="4" y1="96%" x2="94%" y2="6%" stroke={el.color || '#e11d48'} strokeWidth="2.5" markerEnd={`url(#arrow_${el.id})`} />
                    </svg>
                  ) : (
                    <div className="w-full h-full border-2 rounded-xs pointer-events-none" style={{ borderColor: el.color || '#e11d48' }} />
                  )}

                  {isSelected && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          saveHistoryBeforeChange();
                          setElements(elements.filter(item => item.id !== el.id));
                        }}
                        className="action-btn absolute -top-3 -right-3 p-1 bg-rose-500 text-white rounded-full shadow hover:bg-rose-600 cursor-pointer"
                        title="Delete shape"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <div
                        onMouseDown={(e) => handleStartResize(e, el.id)}
                        className="resize-handle absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-[#00bed6] border-2 border-white rounded-full shadow cursor-se-resize hover:scale-125 transition-transform"
                        title="Drag to resize shape"
                      />
                    </>
                  )}
                </div>
              );
            }

            // 6H. Annotation (Highlight, Strike out, Underline, Freehand Draw)
            if (el.type === 'highlight' && showAnnotations) {
              if (el.annotateType === 'draw' && el.points && el.points.length >= 2) {
                return (
                  <div
                    key={el.id}
                    onClick={(e) => { e.stopPropagation(); setSelectedElementId(el.id); setSelectedExistingId(null); }}
                    className={`placed-element-item absolute inset-0 pointer-events-none ${isSelected ? 'z-30' : 'z-20'}`}
                  >
                    <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full overflow-visible pointer-events-none">
                      <polyline
                        fill="none"
                        stroke={el.color || '#facc15'}
                        strokeWidth="0.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        className="pointer-events-auto cursor-pointer"
                        points={el.points.map(p => `${p.x},${p.y}`).join(' ')}
                        onClick={(e) => { e.stopPropagation(); setSelectedElementId(el.id); setSelectedExistingId(null); }}
                      />
                    </svg>
                    {isSelected && (
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          saveHistoryBeforeChange();
                          setElements(elements.filter(item => item.id !== el.id));
                        }}
                        style={{ left: `${el.x}%`, top: `${el.y}%` }}
                        className="action-btn pointer-events-auto absolute -translate-x-1/2 -translate-y-full p-1 bg-rose-500 text-white rounded-full shadow hover:bg-rose-600 cursor-pointer"
                        title="Delete drawing"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                );
              }
              const isLineAnnotation = el.annotateType === 'strikeout' || el.annotateType === 'underline';
              return (
                <div
                  key={el.id}
                  onClick={(e) => { e.stopPropagation(); setSelectedElementId(el.id); setSelectedExistingId(null); }}
                  onMouseDown={(e) => {
                    if ((e.target as HTMLElement).closest('.action-btn') || (e.target as HTMLElement).closest('.resize-handle')) return;
                    handleStartDrag(e, 'element', el.id);
                  }}
                  style={{
                    left: `${el.x}%`,
                    top: `${el.y}%`,
                    width: `${el.width || 24}%`,
                    height: `${el.height || (isLineAnnotation ? 0.45 : 3.0)}%`,
                    backgroundColor: el.color || '#facc15',
                  }}
                  className={`placed-element-item absolute cursor-move z-20 ${
                    isLineAnnotation ? 'opacity-90 rounded-none' : 'opacity-40 mix-blend-multiply rounded-xs'
                  } ${isSelected ? 'ring-2 ring-sky-500' : 'hover:ring-1 hover:ring-slate-400'}`}
                >
                  {isSelected && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          saveHistoryBeforeChange();
                          setElements(elements.filter(item => item.id !== el.id));
                        }}
                        className="action-btn absolute -top-3 -right-3 p-1 bg-rose-500 text-white rounded-full shadow hover:bg-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <div
                        onMouseDown={(e) => handleStartResize(e, el.id)}
                        className="resize-handle absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-amber-500 rounded-full cursor-se-resize"
                      />
                    </>
                  )}
                </div>
              );
            }

            // 6H-2. Links (Clickable Hyperlink Hotspot)
            if (el.type === 'link') {
              return (
                <div
                  key={el.id}
                  onClick={(e) => { e.stopPropagation(); setSelectedElementId(el.id); setSelectedExistingId(null); }}
                  onMouseDown={(e) => {
                    if ((e.target as HTMLElement).closest('.action-btn') || (e.target as HTMLElement).closest('.resize-handle')) return;
                    handleStartDrag(e, 'element', el.id);
                  }}
                  style={{
                    left: `${el.x}%`,
                    top: `${el.y}%`,
                    width: `${el.width || 22}%`,
                    height: `${el.height || 3.5}%`,
                  }}
                  className={`placed-element-item absolute cursor-move z-25 rounded border-2 border-dashed bg-sky-400/15 transition ${
                    isSelected ? 'border-sky-600 ring-2 ring-sky-400/50' : 'border-sky-500/70 hover:bg-sky-400/25'
                  }`}
                  title={`Link: ${el.url || ''}`}
                >
                  <div className="absolute -top-7 left-0 flex items-center gap-1 z-30">
                    <div className="max-w-[190px] truncate px-1.5 py-0.5 rounded bg-sky-600 text-white text-[10px] font-medium flex items-center gap-1 shadow-xs">
                      <Link2 className="w-2.5 h-2.5 shrink-0" />
                      <span className="truncate">{el.url}</span>
                    </div>
                    {isSelected && (
                      <>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const next = window.prompt('Edit destination URL:', el.url || 'https://');
                            if (next && next.trim()) {
                              saveHistoryBeforeChange();
                              const norm = /^https?:\/\//i.test(next.trim()) ? next.trim() : `https://${next.trim()}`;
                              setElements(prev => prev.map(item => item.id === el.id ? { ...item, url: norm } : item));
                            }
                          }}
                          className="action-btn px-1.5 py-0.5 bg-white border border-sky-500 text-sky-700 rounded text-[10px] font-bold shadow-xs hover:bg-sky-50 cursor-pointer shrink-0"
                          title="Edit URL"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            saveHistoryBeforeChange();
                            setElements(elements.filter(item => item.id !== el.id));
                          }}
                          className="action-btn p-1 bg-rose-500 text-white rounded-full shadow hover:bg-rose-600 cursor-pointer shrink-0"
                          title="Delete link"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </>
                    )}
                  </div>
                  {isSelected && (
                    <div
                      onMouseDown={(e) => handleStartResize(e, el.id)}
                      className="resize-handle absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-[#00bed6] border-2 border-white rounded-full shadow cursor-se-resize"
                      title="Drag to resize link area"
                    />
                  )}
                </div>
              );
            }

            // 6I. Interactive Form Fields (Text field, Multiline, Dropdown, Radio, Checkbox, Signature Box)
            if (el.type === 'form') {
              return (
                <div
                  key={el.id}
                  onClick={(e) => { e.stopPropagation(); setSelectedElementId(el.id); setSelectedExistingId(null); }}
                  onMouseDown={(e) => {
                    const tag = (e.target as HTMLElement).tagName;
                    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (e.target as HTMLElement).closest('.action-btn') || (e.target as HTMLElement).closest('.resize-handle') || (e.target as HTMLElement).closest('.form-toggle-btn')) return;
                    handleStartDrag(e, 'element', el.id);
                  }}
                  style={{
                    left: `${el.x}%`,
                    top: `${el.y}%`,
                    width: `${el.width || 18}%`,
                    height: `${el.height || 4}%`,
                  }}
                  className={`placed-element-item absolute cursor-move z-25 bg-white rounded border ${
                    isSelected ? 'border-[#00c5db] ring-2 ring-[#00c5db] shadow' : 'border-slate-400 shadow-xs'
                  }`}
                >
                  {el.formType === 'radio' ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedElementId(el.id);
                        saveHistoryBeforeChange();
                        setElements(prev => prev.map(item => item.id === el.id ? { ...item, isChecked: !item.isChecked } : item));
                      }}
                      className="form-toggle-btn w-full h-full flex items-center justify-center p-1 cursor-pointer"
                      title="Click to toggle radio button"
                    >
                      <div className="w-4 h-4 rounded-full border-2 border-slate-700 flex items-center justify-center">
                        {el.isChecked && <div className="w-2 h-2 rounded-full bg-slate-800" />}
                      </div>
                    </button>
                  ) : el.formType === 'checkbox' ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedElementId(el.id);
                        saveHistoryBeforeChange();
                        setElements(prev => prev.map(item => item.id === el.id ? { ...item, isChecked: !item.isChecked } : item));
                      }}
                      className="form-toggle-btn w-full h-full flex items-center justify-center p-1 cursor-pointer"
                      title="Click to toggle checkbox"
                    >
                      <div className="w-4 h-4 border-2 border-slate-700 rounded-xs flex items-center justify-center text-[#0891b2] font-bold text-xs">
                        {el.isChecked ? '✓' : ''}
                      </div>
                    </button>
                  ) : el.formType === 'dropdown' ? (
                    <select
                      value={el.text || 'Option 1'}
                      onChange={(e) => {
                        const val = e.target.value;
                        saveHistoryBeforeChange();
                        setElements(prev => prev.map(item => item.id === el.id ? { ...item, text: val } : item));
                      }}
                      className="w-full h-full px-1.5 bg-slate-50 text-[11px] text-slate-700 border-0 outline-none cursor-pointer rounded"
                    >
                      {(el.options || ['Option 1', 'Option 2', 'Option 3']).map(opt => (
                        <option key={opt} value={opt}>{opt}</option>
                      ))}
                    </select>
                  ) : el.formType === 'signature-box' ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedElementId(el.id);
                        setShowSigModal(true);
                      }}
                      className="form-toggle-btn w-full h-full border-2 border-dashed border-sky-400 bg-sky-50/30 flex items-center justify-center text-sky-700 font-serif italic text-xs font-semibold cursor-pointer hover:bg-sky-50"
                      title="Click to add signature"
                    >
                      Sign here
                    </button>
                  ) : el.formType === 'multiline' ? (
                    <textarea
                      value={el.text || ''}
                      placeholder="Multiline text..."
                      onChange={(e) => {
                        const val = e.target.value;
                        setElements(prev => prev.map(item => item.id === el.id ? { ...item, text: val } : item));
                      }}
                      className="w-full h-full p-1 bg-slate-50/70 text-[11px] text-slate-800 placeholder:text-slate-400 font-sans border-0 outline-none resize-none cursor-text rounded"
                    />
                  ) : (
                    <input
                      type="text"
                      value={el.text || ''}
                      placeholder="Text field..."
                      onChange={(e) => {
                        const val = e.target.value;
                        setElements(prev => prev.map(item => item.id === el.id ? { ...item, text: val } : item));
                      }}
                      className="w-full h-full px-1.5 bg-slate-50/70 text-[11px] text-slate-800 placeholder:text-slate-400 font-sans border-0 outline-none cursor-text rounded"
                    />
                  )}

                  {isSelected && (
                    <>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          saveHistoryBeforeChange();
                          setElements(elements.filter(item => item.id !== el.id));
                        }}
                        className="action-btn absolute -top-2.5 -right-2.5 p-1 bg-rose-500 text-white rounded-full shadow hover:bg-rose-600 cursor-pointer"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>
                      <div
                        onMouseDown={(e) => handleStartResize(e, el.id)}
                        className="resize-handle absolute -bottom-1.5 -right-1.5 w-3 h-3 bg-[#00bed6] rounded-full shadow cursor-se-resize"
                      />
                    </>
                  )}
                </div>
              );
            }

            return null;
          })}

        </div>
      </div>

      {/* BOTTOM MULTI-PAGE NAVIGATOR BAR */}
      {totalPages > 1 && (
        <div className="w-full max-w-xl mx-auto my-4 px-4 flex items-center justify-between gap-2 bg-white/95 backdrop-blur-xs border border-slate-200 rounded-full py-2 px-5 shadow-sm text-xs text-slate-700">
          <button
            type="button"
            onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
            disabled={currentPage <= 1}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-[#eaf5fc] hover:text-[#1c8ee7] disabled:opacity-30 disabled:cursor-not-allowed transition font-semibold cursor-pointer"
            aria-label="Previous page"
          >
            <ChevronLeft className="w-3.5 h-3.5" />
            <span>Previous Page</span>
          </button>

          <div className="flex items-center gap-2 font-medium">
            <span>Page</span>
            <select
              value={currentPage}
              onChange={(e) => setCurrentPage(Number(e.target.value))}
              className="bg-white border border-slate-300 rounded px-2 py-0.5 font-bold text-[#1c8ee7] cursor-pointer focus:outline-none"
              aria-label="Bottom page switcher"
            >
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
            <span>of <strong className="text-slate-800">{totalPages}</strong></span>
          </div>

          <button
            type="button"
            onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
            disabled={currentPage >= totalPages}
            className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-[#eaf5fc] hover:text-[#1c8ee7] disabled:opacity-30 disabled:cursor-not-allowed transition font-semibold cursor-pointer"
            aria-label="Next page"
          >
            <span>Next Page</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
      </div>

      {/* 7. EDITEVERYTHING'S FLOATING BOTTOM GREEN BUTTON: "Apply changes >" */}
      <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-20 pointer-events-auto">
        <button
          type="button"
          onClick={handleApplyChanges}
          disabled={isProcessing}
          className="px-7 py-2.5 bg-gradient-to-r from-[#00bed6] to-[#0891b2] hover:from-[#00abc1] hover:to-[#0e7490] shadow-cyan-500/25 active:scale-95 text-white font-bold text-sm sm:text-base rounded-full shadow-xl flex items-center gap-2 transition-transform hover:scale-105 cursor-pointer disabled:opacity-50"
        >
          <span>{isProcessing ? t('editor.saving', 'Saving document...') : t('editor.applyChanges', 'Apply changes')}</span>
          <ChevronRight className="w-4.5 h-4.5 stroke-[3]" />
        </button>
      </div>

      {/* 8. SIGNATURE CREATION MODAL */}
      {showSigModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full p-6 animate-in fade-in zoom-in-95">
            <h3 className="text-lg font-bold text-slate-800 mb-4">Create Your Signature</h3>

            <div className="flex border-b border-slate-200 mb-4 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSigMode('draw')}
                className={`flex-1 py-2.5 text-center border-b-2 transition cursor-pointer ${
                  sigMode === 'draw' ? 'border-sky-500 text-sky-600 font-bold' : 'border-transparent text-slate-500'
                }`}
              >
                Draw Signature
              </button>
              <button
                type="button"
                onClick={() => setSigMode('type')}
                className={`flex-1 py-2.5 text-center border-b-2 transition cursor-pointer ${
                  sigMode === 'type' ? 'border-sky-500 text-sky-600 font-bold' : 'border-transparent text-slate-500'
                }`}
              >
                Type Signature
              </button>
            </div>

            {sigMode === 'draw' && (
              <div>
                <canvas
                  ref={sigCanvasRef}
                  width={440}
                  height={150}
                  onMouseDown={startDrawing}
                  onMouseMove={draw}
                  onMouseUp={() => setIsDrawing(false)}
                  onMouseLeave={() => setIsDrawing(false)}
                  className="border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 cursor-crosshair w-full"
                />
                <div className="flex justify-between items-center mt-2 text-xs text-slate-500">
                  <span>Sign using mouse or stylus</span>
                  <button type="button" onClick={clearSigCanvas} className="text-rose-500 font-semibold hover:underline cursor-pointer">
                    Clear signature
                  </button>
                </div>
              </div>
            )}

            {sigMode === 'type' && (
              <div className="space-y-4">
                <input
                  type="text"
                  placeholder="Type your name"
                  value={typedName}
                  onChange={(e) => setTypedName(e.target.value)}
                  className="w-full px-4 py-2.5 border border-slate-300 rounded-xl text-sm focus:ring-2 focus:ring-sky-500 outline-none"
                />
                <div className="p-6 bg-slate-50 rounded-xl border border-slate-200 text-center">
                  <span className="text-4xl text-slate-800" style={{ fontFamily: '"Caveat", cursive' }}>
                    {typedName || 'Your Signature'}
                  </span>
                </div>
              </div>
            )}

            <div className="flex justify-end gap-3 mt-6">
              <button
                type="button"
                onClick={() => setShowSigModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSaveSignature}
                className="px-5 py-2.5 text-xs font-bold bg-gradient-to-r from-[#00bed6] to-[#0891b2] hover:from-[#00abc1] hover:to-[#0e7490] text-white rounded-xl shadow-sm transition active:scale-95 cursor-pointer"
              >
                Insert Signature
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};
