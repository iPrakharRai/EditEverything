import React, { useState, useRef, useEffect, useCallback } from 'react';
import * as pdfjsLib from 'pdfjs-dist';
import {
  ArrowLeft,
  FileSignature,
  Download,
  Calendar,
  Check,
  X,
  Plus,
  Trash2,
  ChevronLeft,
  ChevronRight,
  Type,
  Upload,
  CheckCircle2,
  Loader2,
  ZoomIn,
  ZoomOut,
  Move,
} from 'lucide-react';
import { applyPdfEditorChanges, downloadBlob } from '../utils/pdfProcessor';
import { isImageFile } from '../utils/imageCompressor';
import { PlacedElement } from '../types';
import { FileDropzone } from '../components/FileDropzone';

if (typeof window !== 'undefined' && !pdfjsLib.GlobalWorkerOptions.workerSrc) {
  pdfjsLib.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.js';
}

interface FillSignProps {
  onBack: () => void;
}

type DateFormatStyle = 'iso' | 'slash' | 'long';

function formatDateValue(isoDate: string, style: DateFormatStyle): string {
  const parts = isoDate.split('-').map(Number);
  if (parts.length !== 3 || parts.some(isNaN)) return isoDate;
  const [y, m, d] = parts;
  if (style === 'slash') {
    return `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
  }
  if (style === 'long') {
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }
  return isoDate;
}

/**
 * Crops empty transparent borders from a signature canvas so the saved PNG
 * hugs the actual ink strokes tightly for razor-sharp positioning on PDF lines.
 */
function trimCanvasToPng(source: HTMLCanvasElement): { dataUrl: string; width: number; height: number } | null {
  const ctx = source.getContext('2d');
  if (!ctx) return null;
  const { width, height } = source;
  const imgData = ctx.getImageData(0, 0, width, height).data;

  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const alpha = imgData[(y * width + x) * 4 + 3];
      if (alpha > 8) {
        if (x < minX) minX = x;
        if (x > maxX) maxX = x;
        if (y < minY) minY = y;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) {
    return null; // Empty canvas
  }

  const pad = 6;
  const cropX = Math.max(0, minX - pad);
  const cropY = Math.max(0, minY - pad);
  const cropW = Math.min(width - cropX, maxX - minX + 1 + pad * 2);
  const cropH = Math.min(height - cropY, maxY - minY + 1 + pad * 2);

  const trimmed = document.createElement('canvas');
  trimmed.width = cropW;
  trimmed.height = cropH;
  const tCtx = trimmed.getContext('2d');
  if (!tCtx) return null;
  tCtx.drawImage(source, cropX, cropY, cropW, cropH, 0, 0, cropW, cropH);

  return {
    dataUrl: trimmed.toDataURL('image/png'),
    width: cropW,
    height: cropH,
  };
}

export const FillSign: React.FC<FillSignProps> = ({ onBack }) => {
  const [file, setFile] = useState<{ name: string; bytes: Uint8Array } | null>(null);
  const [isImageDoc, setIsImageDoc] = useState(false);
  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [totalPages, setTotalPages] = useState(1);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageDims, setPageDims] = useState<{ width: number; height: number }>({ width: 595, height: 842 });
  const [zoom, setZoom] = useState(100);
  const [containerWidthPx, setContainerWidthPx] = useState(595);
  const [isRenderingPage, setIsRenderingPage] = useState(false);
  const sourceImageRef = useRef<HTMLImageElement | null>(null);

  const [elements, setElements] = useState<PlacedElement[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingTextId, setEditingTextId] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  // Date tool settings
  const [selectedDateIso, setSelectedDateIso] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [dateFormat, setDateFormat] = useState<DateFormatStyle>('iso');
  const [showDatePopover, setShowDatePopover] = useState(false);

  // Signature modal state
  const [showSigModal, setShowSigModal] = useState(false);
  const [sigMode, setSigMode] = useState<'draw' | 'type' | 'upload'>('draw');
  const [typedName, setTypedName] = useState('John Doe');
  const [typedFont, setTypedFont] = useState<'"Pacifico", cursive' | '"Caveat", cursive' | 'Georgia, serif'>('"Pacifico", cursive');
  const [inkColor, setInkColor] = useState<'#0f172a' | '#1d4ed8' | '#0369a1'>('#0f172a');
  const [isDrawing, setIsDrawing] = useState(false);
  const sigCanvasRef = useRef<HTMLCanvasElement>(null);
  const sigUploadRef = useRef<HTMLInputElement>(null);

  const bgCanvasRef = useRef<HTMLCanvasElement>(null);
  const pageContainerRef = useRef<HTMLDivElement>(null);

  // Active drag / resize state
  const [dragState, setDragState] = useState<{
    mode: 'move' | 'resize';
    id: string;
    startX: number;
    startY: number;
    origX: number;
    origY: number;
    origW: number;
    origH: number;
  } | null>(null);

  // Load uploaded PDF or Image into canvas
  useEffect(() => {
    if (!file) {
      setIsImageDoc(false);
      setPdfDoc(null);
      sourceImageRef.current = null;
      setTotalPages(1);
      setCurrentPage(1);
      setElements([]);
      setSelectedId(null);
      setSavedNotice(false);
      return;
    }

    let isMounted = true;

    if (isImageFile(file)) {
      setIsImageDoc(true);
      setPdfDoc(null);
      setTotalPages(1);
      setCurrentPage(1);
      setIsRenderingPage(true);

      const blob = new Blob([file.bytes as unknown as BlobPart]);
      const url = URL.createObjectURL(blob);
      const img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        if (!isMounted) return;
        sourceImageRef.current = img;
        const natW = img.naturalWidth || img.width;
        const natH = img.naturalHeight || img.height;
        const virtualW = 612;
        const virtualH = Math.max(120, Math.round((virtualW * natH) / Math.max(1, natW)));
        setPageDims({ width: virtualW, height: virtualH });

        const canvas = bgCanvasRef.current;
        if (canvas) {
          canvas.width = natW;
          canvas.height = natH;
          const ctx = canvas.getContext('2d');
          ctx?.drawImage(img, 0, 0, natW, natH);
        }
        setIsRenderingPage(false);
      };
      img.onerror = () => {
        URL.revokeObjectURL(url);
        if (isMounted) setIsRenderingPage(false);
        alert('Could not decode uploaded image file.');
      };
      img.src = url;

      return () => {
        isMounted = false;
      };
    }

    setIsImageDoc(false);
    sourceImageRef.current = null;
    const loadDoc = async () => {
      try {
        const loadingTask = pdfjsLib.getDocument({ data: new Uint8Array(file.bytes.slice(0)) });
        const doc = await loadingTask.promise;
        if (!isMounted) return;
        setPdfDoc(doc);
        setTotalPages(doc.numPages || 1);
        setCurrentPage(1);
      } catch (err) {
        console.error('Failed to load PDF in Fill & Sign:', err);
        alert('Could not open PDF file. Please verify it is a valid, unlocked PDF.');
      }
    };
    loadDoc();

    return () => {
      isMounted = false;
    };
  }, [file]);

  // Render active PDF page onto background canvas
  useEffect(() => {
    if (!pdfDoc || !bgCanvasRef.current) return;

    let isMounted = true;
    let renderTask: any = null;

    const renderPage = async () => {
      try {
        setIsRenderingPage(true);
        const page = await pdfDoc.getPage(currentPage);
        const unscaled = page.getViewport({ scale: 1.0 });
        if (isMounted) {
          setPageDims({ width: unscaled.width, height: unscaled.height });
        }

        const renderScale = 2.0; // Sharp 2x retina canvas rendering
        const viewport = page.getViewport({ scale: renderScale });
        const canvas = bgCanvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (!ctx) return;

        canvas.width = Math.floor(viewport.width);
        canvas.height = Math.floor(viewport.height);

        renderTask = page.render({ canvasContext: ctx, viewport });
        await renderTask.promise;
      } catch (err: any) {
        if (err?.name !== 'RenderingCancelledException') {
          console.error('Fill & Sign page render error:', err);
        }
      } finally {
        if (isMounted) setIsRenderingPage(false);
      }
    };

    renderPage();

    return () => {
      isMounted = false;
      if (renderTask) renderTask.cancel();
    };
  }, [pdfDoc, currentPage]);

  // Observe rendered page DOM width so font sizes scale 1:1 with PDF points
  useEffect(() => {
    const el = pageContainerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const updateSize = () => {
      if (el.clientWidth > 0) {
        setContainerWidthPx(el.clientWidth);
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, [pdfDoc, isImageDoc, file, zoom, currentPage]);

  const domScale = containerWidthPx / (pageDims.width || 595);

  // Global smooth pointer dragging & aspect-locked resizing
  useEffect(() => {
    if (!dragState) return;

    const handlePointerMove = (e: PointerEvent) => {
      const container = pageContainerRef.current;
      if (!container) return;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;

      const dxPct = ((e.clientX - dragState.startX) / rect.width) * 100;
      const dyPct = ((e.clientY - dragState.startY) / rect.height) * 100;

      setElements((prev) =>
        prev.map((el) => {
          if (el.id !== dragState.id) return el;

          if (dragState.mode === 'move') {
            const maxW = el.width ? 100 - el.width : 94;
            const maxH = el.height ? 100 - el.height : 96;
            const nextX = Math.max(0, Math.min(maxW, dragState.origX + dxPct));
            const nextY = Math.max(0, Math.min(maxH, dragState.origY + dyPct));
            return { ...el, x: nextX, y: nextY };
          } else {
            // Preserve aspect ratio cleanly while resizing signature width
            const nextW = Math.max(6, Math.min(80 - el.x, dragState.origW + dxPct));
            const ratio = dragState.origW > 0 ? dragState.origH / dragState.origW : 0.4;
            const nextH = Math.max(3, Math.min(95 - el.y, nextW * ratio));
            return { ...el, width: nextW, height: nextH };
          }
        })
      );
    };

    const handlePointerUp = () => {
      setDragState(null);
    };

    window.addEventListener('pointermove', handlePointerMove);
    window.addEventListener('pointerup', handlePointerUp);
    window.addEventListener('pointercancel', handlePointerUp);
    return () => {
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', handlePointerUp);
      window.removeEventListener('pointercancel', handlePointerUp);
    };
  }, [dragState]);

  // Keyboard nudging & deletion for selected item
  useEffect(() => {
    if (!selectedId || editingTextId || showSigModal) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

      if (e.key === 'Delete' || e.key === 'Backspace') {
        e.preventDefault();
        setElements((prev) => prev.filter((item) => item.id !== selectedId));
        setSelectedId(null);
        return;
      }

      const step = e.shiftKey ? 2 : 0.4;
      let dx = 0;
      let dy = 0;
      if (e.key === 'ArrowLeft') dx = -step;
      else if (e.key === 'ArrowRight') dx = step;
      else if (e.key === 'ArrowUp') dy = -step;
      else if (e.key === 'ArrowDown') dy = step;
      else return;

      e.preventDefault();
      setElements((prev) =>
        prev.map((item) =>
          item.id === selectedId
            ? {
                ...item,
                x: Math.max(0, Math.min(95, item.x + dx)),
                y: Math.max(0, Math.min(95, item.y + dy)),
              }
            : item
        )
      );
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedId, editingTextId, showSigModal]);

  // Signature drawing handlers using Pointer Events (supports Mouse + Touch + Stylus)
  const getCanvasPoint = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  };

  const startDrawing = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    canvas.setPointerCapture(e.pointerId);
    const { x, y } = getCanvasPoint(e);
    setIsDrawing(true);
    ctx.beginPath();
    ctx.moveTo(x, y);
  };

  const draw = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!isDrawing) return;
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCanvasPoint(e);
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = inkColor;
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = sigCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    ctx?.clearRect(0, 0, canvas.width, canvas.height);
  };

  const placeSignatureImage = useCallback(
    (dataUrl: string, natW: number, natH: number) => {
      const pageAspect = pageDims.width / (pageDims.height || 842);
      const sigAspect = natW / Math.max(1, natH);
      const widthPct = Math.min(34, Math.max(16, sigAspect > 2.8 ? 26 : 20));
      const heightPct = Math.max(3, Math.min(30, (widthPct * pageAspect) / Math.max(0.2, sigAspect)));

      const newId = 'sig_' + Date.now();
      setElements((prev) => [
        ...prev,
        {
          id: newId,
          type: 'signature',
          pageNumber: currentPage,
          x: Math.max(10, 50 - widthPct / 2),
          y: Math.max(10, 55 - heightPct / 2),
          width: widthPct,
          height: heightPct,
          dataUrl,
        },
      ]);
      setSelectedId(newId);
      setShowSigModal(false);
    },
    [currentPage, pageDims]
  );

  const addSignature = () => {
    if (sigMode === 'draw') {
      const canvas = sigCanvasRef.current;
      if (!canvas) return;
      const trimmed = trimCanvasToPng(canvas);
      if (!trimmed) {
        alert('Please draw your signature first before adopting.');
        return;
      }
      placeSignatureImage(trimmed.dataUrl, trimmed.width, trimmed.height);
    } else if (sigMode === 'type') {
      const offCanvas = document.createElement('canvas');
      offCanvas.width = 760;
      offCanvas.height = 180;
      const ctx = offCanvas.getContext('2d');
      if (!ctx) return;
      const label = (typedName || 'John Doe').trim();
      ctx.font = `72px ${typedFont}`;
      ctx.fillStyle = inkColor;
      ctx.textBaseline = 'middle';
      ctx.fillText(label, 24, 92);

      const trimmed = trimCanvasToPng(offCanvas);
      if (!trimmed) return;
      placeSignatureImage(trimmed.dataUrl, trimmed.width, trimmed.height);
    }
  };

  const handleUploadSignature = (e: React.ChangeEvent<HTMLInputElement>) => {
    const imgFile = e.target.files?.[0];
    if (!imgFile) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = reader.result as string;
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = img.naturalWidth;
        c.height = img.naturalHeight;
        const ctx = c.getContext('2d');
        if (ctx) {
          ctx.drawImage(img, 0, 0);
          const trimmed = trimCanvasToPng(c);
          if (trimmed) {
            placeSignatureImage(trimmed.dataUrl, trimmed.width, trimmed.height);
            return;
          }
          placeSignatureImage(c.toDataURL('image/png'), c.width, c.height);
        }
      };
      img.src = result;
    };
    reader.readAsDataURL(imgFile);
    e.target.value = '';
  };

  const addDate = (iso = selectedDateIso, fmt = dateFormat) => {
    const formatted = formatDateValue(iso, fmt);
    const newId = 'date_' + Date.now();
    setElements((prev) => [
      ...prev,
      {
        id: newId,
        type: 'text',
        pageNumber: currentPage,
        x: 56,
        y: 62,
        text: formatted,
        fontSize: 12,
        color: '#0f172a',
      },
    ]);
    setSelectedId(newId);
    setShowDatePopover(false);
  };

  const addTextField = () => {
    const newId = 'txt_' + Date.now();
    setElements((prev) => [
      ...prev,
      {
        id: newId,
        type: 'text',
        pageNumber: currentPage,
        x: 20,
        y: 45,
        text: 'Type text here',
        fontSize: 13,
        color: '#0f172a',
      },
    ]);
    setSelectedId(newId);
    setEditingTextId(newId);
  };

  const addCheckmark = (type: '✓' | '✗') => {
    const newId = 'mark_' + Date.now();
    setElements((prev) => [
      ...prev,
      {
        id: newId,
        type: 'text',
        pageNumber: currentPage,
        x: 22,
        y: 50,
        text: type,
        fontSize: 16,
        color: type === '✓' ? '#16a34a' : '#dc2626',
        isBold: true,
      },
    ]);
    setSelectedId(newId);
  };

  const handleSave = async () => {
    if (!file) return;
    setIsProcessing(true);
    setSelectedId(null);
    setEditingTextId(null);
    try {
      const cleanBase = file.name.replace(/\.[^/.]+$/, '');

      if (isImageDoc && sourceImageRef.current) {
        const srcImg = sourceImageRef.current;
        const natW = srcImg.naturalWidth || srcImg.width;
        const natH = srcImg.naturalHeight || srcImg.height;
        const exportCanvas = document.createElement('canvas');
        exportCanvas.width = natW;
        exportCanvas.height = natH;
        const eCtx = exportCanvas.getContext('2d');
        if (!eCtx) throw new Error('Canvas 2D context unavailable');

        eCtx.drawImage(srcImg, 0, 0, natW, natH);
        const exportScale = natW / (pageDims.width || 612);

        for (const el of elements) {
          if (el.pageNumber !== 1) continue;
          const xPx = (el.x / 100) * natW;
          const yPx = (el.y / 100) * natH;

          if (el.type === 'signature' && el.dataUrl) {
            const sigImg = await new Promise<HTMLImageElement>((resolve, reject) => {
              const im = new Image();
              im.onload = () => resolve(im);
              im.onerror = reject;
              im.src = el.dataUrl!;
            });
            const wPx = ((el.width || 22) / 100) * natW;
            const hPx = ((el.height || 8) / 100) * natH;
            eCtx.drawImage(sigImg, xPx, yPx, wPx, hPx);
          } else if (el.type === 'text' && el.text) {
            const fontSizePx = (el.fontSize || 14) * exportScale;
            eCtx.fillStyle = el.color || '#0f172a';
            eCtx.font = `${el.isBold ? 'bold ' : ''}${fontSizePx}px Helvetica, Arial, sans-serif`;
            eCtx.textBaseline = 'top';
            eCtx.fillText(el.text, xPx, yPx);
          }
        }

        const blob = await new Promise<Blob>((resolve, reject) => {
          exportCanvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Image export failed'))), 'image/png');
        });
        downloadBlob(blob, `signed_${cleanBase}.png`, 'image/png');
        setSavedNotice(true);
      } else {
        const signed = await applyPdfEditorChanges(file.bytes, elements);
        downloadBlob(signed, `signed_${cleanBase}.pdf`);
        setSavedNotice(true);
      }
    } catch (err) {
      console.error(err);
      alert('Error saving signed file. Please try again.');
    } finally {
      setIsProcessing(false);
    }
  };

  const selectedElement = elements.find((el) => el.id === selectedId) || null;
  const pageElements = elements.filter((el) => el.pageNumber === currentPage);
  const displayWidthPx = Math.round(Math.min(780, pageDims.width * 1.15) * (zoom / 100));

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to all tools
      </button>

      <div className="text-center mb-8">
        <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center mx-auto mb-3 shadow-sm">
          <FileSignature className="w-6 h-6" />
        </div>
        <h2 className="text-3xl font-extrabold text-slate-800">Fill &amp; Sign PDF &amp; Images</h2>
        <p className="text-sm text-slate-500 mt-1 max-w-lg mx-auto">
          Draw, type, or upload your signature, pick any date, fill out text, and drag items onto any PDF or image.
        </p>
      </div>

      {!file ? (
        <FileDropzone
          onFileLoaded={(f) => setFile(f)}
          accept="application/pdf,image/*,.pdf,.png,.jpg,.jpeg,.webp,.bmp"
          title="Upload PDF or Image to Fill & Sign"
          subtitle="Supports PDF, JPG, PNG, WebP, and BMP. Files stay 100% private in your browser."
        />
      ) : (
        <div className="space-y-4">
          {/* Top Quick Actions Bar */}
          <div className="sticky top-16 z-30 flex flex-wrap items-center justify-between gap-3 bg-white/95 backdrop-blur-sm p-3 rounded-xl border border-slate-200 shadow-sm">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setShowSigModal(true)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg shadow-xs flex items-center gap-1.5 transition cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add Signature</span>
              </button>

              {/* Date Button + Custom Date Picker Popover */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowDatePopover((v) => !v)}
                  className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5 text-blue-600" />
                  <span>Add Date</span>
                </button>

                {showDatePopover && (
                  <div className="absolute left-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 p-3.5 z-50 space-y-3">
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">
                        Select Date
                      </label>
                      <input
                        type="date"
                        value={selectedDateIso}
                        onChange={(e) => setSelectedDateIso(e.target.value)}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-800"
                      />
                    </div>
                    <div>
                      <label className="text-[11px] font-bold text-slate-600 block mb-1">
                        Format
                      </label>
                      <select
                        value={dateFormat}
                        onChange={(e) => setDateFormat(e.target.value as DateFormatStyle)}
                        className="w-full px-2.5 py-1.5 border border-slate-300 rounded-lg text-xs text-slate-800 bg-white"
                      >
                        <option value="iso">{formatDateValue(selectedDateIso, 'iso')} (YYYY-MM-DD)</option>
                        <option value="slash">{formatDateValue(selectedDateIso, 'slash')} (DD/MM/YYYY)</option>
                        <option value="long">{formatDateValue(selectedDateIso, 'long')}</option>
                      </select>
                    </div>
                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setShowDatePopover(false)}
                        className="px-2.5 py-1.5 text-xs text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        onClick={() => addDate(selectedDateIso, dateFormat)}
                        className="px-3 py-1.5 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg cursor-pointer"
                      >
                        Place Date
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={addTextField}
                className="px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-800 text-xs font-semibold rounded-lg flex items-center gap-1.5 transition cursor-pointer"
              >
                <Type className="w-3.5 h-3.5 text-indigo-600" />
                <span>Add Text</span>
              </button>

              <button
                type="button"
                onClick={() => addCheckmark('✓')}
                className="px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-xs font-semibold rounded-lg flex items-center gap-1 transition cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Checkmark</span>
              </button>

              <button
                type="button"
                onClick={() => addCheckmark('✗')}
                className="px-3 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold rounded-lg flex items-center gap-1 transition cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
                <span>Cross</span>
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {/* Zoom */}
              <div className="flex items-center gap-1 bg-slate-100 rounded-lg px-2 py-1 text-xs font-semibold text-slate-700">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(60, z - 15))}
                  className="p-1 hover:text-slate-950 cursor-pointer"
                  title="Zoom out"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="w-10 text-center">{zoom}%</span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(160, z + 15))}
                  className="p-1 hover:text-slate-950 cursor-pointer"
                  title="Zoom in"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
              </div>

              {/* Pagination */}
              <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <button
                  type="button"
                  disabled={currentPage <= 1}
                  onClick={() => {
                    setCurrentPage((p) => Math.max(1, p - 1));
                    setSelectedId(null);
                  }}
                  className="p-1 disabled:opacity-30 hover:text-slate-900 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span>
                  Page {currentPage} of {totalPages}
                </span>
                <button
                  type="button"
                  disabled={currentPage >= totalPages}
                  onClick={() => {
                    setCurrentPage((p) => Math.min(totalPages, p + 1));
                    setSelectedId(null);
                  }}
                  className="p-1 disabled:opacity-30 hover:text-slate-900 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                onClick={handleSave}
                disabled={isProcessing}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl shadow transition active:scale-95 flex items-center gap-2 cursor-pointer"
              >
                {isProcessing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                <span>{isProcessing ? 'Signing...' : isImageDoc ? 'Download Signed Image' : 'Download Signed PDF'}</span>
              </button>
            </div>
          </div>

          {/* Selected Element Properties Strip */}
          {selectedElement && (
            <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 bg-blue-50/90 border border-blue-200 rounded-xl text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <span className="font-bold text-blue-900 flex items-center gap-1.5">
                  <Move className="w-3.5 h-3.5" />
                  Drag element anywhere on the page (or use arrow keys to nudge)
                </span>

                {selectedElement.type === 'text' && (
                  <>
                    <div className="flex items-center gap-1 bg-white px-2 py-1 rounded-lg border border-blue-200">
                      <span className="text-slate-500 font-semibold">Text:</span>
                      <input
                        type="text"
                        value={selectedElement.text || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setElements((prev) =>
                            prev.map((item) => (item.id === selectedElement.id ? { ...item, text: val } : item))
                          );
                        }}
                        className="px-1.5 py-0.5 text-xs font-semibold text-slate-800 outline-none w-36 bg-transparent"
                      />
                    </div>

                    <div className="flex items-center gap-1 bg-white px-2 py-1 rounded-lg border border-blue-200">
                      <span className="text-slate-500 font-semibold">Size:</span>
                      <button
                        type="button"
                        onClick={() =>
                          setElements((prev) =>
                            prev.map((item) =>
                              item.id === selectedElement.id
                                ? { ...item, fontSize: Math.max(8, (item.fontSize || 12) - 1) }
                                : item
                            )
                          )
                        }
                        className="px-1.5 font-bold hover:bg-slate-100 rounded cursor-pointer"
                      >
                        -
                      </button>
                      <span className="font-bold w-6 text-center">{selectedElement.fontSize || 12}</span>
                      <button
                        type="button"
                        onClick={() =>
                          setElements((prev) =>
                            prev.map((item) =>
                              item.id === selectedElement.id
                                ? { ...item, fontSize: Math.min(48, (item.fontSize || 12) + 1) }
                                : item
                            )
                          )
                        }
                        className="px-1.5 font-bold hover:bg-slate-100 rounded cursor-pointer"
                      >
                        +
                      </button>
                    </div>
                  </>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setElements((prev) => prev.filter((item) => item.id !== selectedElement.id));
                  setSelectedId(null);
                }}
                className="px-2.5 py-1 bg-rose-100 hover:bg-rose-200 text-rose-700 font-bold rounded-lg flex items-center gap-1 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Remove</span>
              </button>
            </div>
          )}

          {savedNotice && (
            <div className="flex items-center justify-between px-4 py-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-800 font-semibold">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                Signed {isImageDoc ? 'image' : 'PDF'} downloaded! Every signature, date, and mark was saved at its exact position.
              </span>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setSavedNotice(false);
                }}
                className="underline hover:text-emerald-950 cursor-pointer"
              >
                Sign another file
              </button>
            </div>
          )}

          {/* Real PDF Document Canvas & Draggable Overlay Layer */}
          <div
            onClick={() => {
              setSelectedId(null);
              setEditingTextId(null);
              setShowDatePopover(false);
            }}
            className="w-full overflow-x-auto flex justify-center py-4 px-2 bg-slate-100 rounded-2xl border border-slate-200 custom-scrollbar"
          >
            <div
              ref={pageContainerRef}
              style={{
                width: `${displayWidthPx}px`,
                aspectRatio: `${pageDims.width} / ${pageDims.height}`,
              }}
              className="relative bg-white shadow-xl border border-slate-300 select-none shrink-0 overflow-hidden"
            >
              {/* Actual Rendered PDF Page */}
              <canvas ref={bgCanvasRef} className="block w-full h-full pointer-events-none" />

              {isRenderingPage && (
                <div className="absolute inset-0 bg-white/70 flex items-center justify-center z-10">
                  <Loader2 className="w-7 h-7 text-blue-600 animate-spin" />
                </div>
              )}

              {/* Alignment guidelines while dragging */}
              {dragState && selectedElement && (
                <div className="absolute inset-0 pointer-events-none z-20">
                  <div
                    style={{ left: `${selectedElement.x}%` }}
                    className="absolute top-0 bottom-0 w-px bg-cyan-500/70"
                  />
                  <div
                    style={{ top: `${selectedElement.y}%` }}
                    className="absolute left-0 right-0 h-px bg-cyan-500/70"
                  />
                </div>
              )}

              {/* Interactive Draggable Elements Layer (Exact 1:1 % coordinates with zero padding offset) */}
              {pageElements.map((el) => {
                const isSelected = selectedId === el.id;
                const isEditing = editingTextId === el.id;

                if (el.type === 'signature' && el.dataUrl) {
                  return (
                    <div
                      key={el.id}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedId(el.id);
                      }}
                      onPointerDown={(e) => {
                        e.stopPropagation();
                        setSelectedId(el.id);
                        setDragState({
                          mode: 'move',
                          id: el.id,
                          startX: e.clientX,
                          startY: e.clientY,
                          origX: el.x,
                          origY: el.y,
                          origW: el.width || 22,
                          origH: el.height || 8,
                        });
                      }}
                      style={{
                        left: `${el.x}%`,
                        top: `${el.y}%`,
                        width: `${el.width || 22}%`,
                        height: `${el.height || 8}%`,
                        touchAction: 'none',
                        boxShadow: isSelected ? '0 0 0 2px #2563eb' : '0 0 0 1px rgba(37, 99, 235, 0.35)',
                      }}
                      className={`absolute cursor-move group transition-shadow ${
                        isSelected ? 'z-30 bg-blue-50/15' : 'z-20 hover:bg-blue-50/10'
                      }`}
                    >
                      <img
                        src={el.dataUrl}
                        alt="Signature"
                        draggable={false}
                        className="w-full h-full object-fill pointer-events-none block"
                      />

                      {/* Delete Button */}
                      <button
                        type="button"
                        onPointerDown={(e) => e.stopPropagation()}
                        onClick={(e) => {
                          e.stopPropagation();
                          setElements((prev) => prev.filter((item) => item.id !== el.id));
                          setSelectedId(null);
                        }}
                        className={`absolute -top-3 -right-3 p-1 bg-rose-500 text-white rounded-full shadow transition cursor-pointer ${
                          isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                        title="Delete signature"
                      >
                        <Trash2 className="w-3 h-3" />
                      </button>

                      {/* Bottom-Right Aspect-Locked Resize Handle */}
                      <div
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          setSelectedId(el.id);
                          setDragState({
                            mode: 'resize',
                            id: el.id,
                            startX: e.clientX,
                            startY: e.clientY,
                            origX: el.x,
                            origY: el.y,
                            origW: el.width || 22,
                            origH: el.height || 8,
                          });
                        }}
                        style={{ touchAction: 'none' }}
                        title="Drag corner to resize"
                        className={`absolute -bottom-1.5 -right-1.5 w-3.5 h-3.5 bg-blue-600 border-2 border-white rounded-xs cursor-nwse-resize shadow ${
                          isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                        }`}
                      />
                    </div>
                  );
                }

                // Text / Date / Checkmark / Cross element
                const scaledFontSize = (el.fontSize || 14) * domScale;
                return (
                  <div
                    key={el.id}
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(el.id);
                    }}
                    onDoubleClick={(e) => {
                      e.stopPropagation();
                      setSelectedId(el.id);
                      setEditingTextId(el.id);
                    }}
                    onPointerDown={(e) => {
                      if (isEditing) return;
                      e.stopPropagation();
                      setSelectedId(el.id);
                      setDragState({
                        mode: 'move',
                        id: el.id,
                        startX: e.clientX,
                        startY: e.clientY,
                        origX: el.x,
                        origY: el.y,
                        origW: 0,
                        origH: 0,
                      });
                    }}
                    style={{
                      left: `${el.x}%`,
                      top: `${el.y}%`,
                      touchAction: 'none',
                      boxShadow: isSelected ? '0 0 0 1.5px #2563eb' : '0 0 0 1px rgba(37, 99, 235, 0.25)',
                    }}
                    className={`absolute cursor-move group whitespace-nowrap leading-none ${
                      isSelected ? 'z-30 bg-blue-50/20' : 'z-20 hover:bg-blue-50/15'
                    }`}
                    title="Drag to move • Double-click to edit"
                  >
                    {isEditing ? (
                      <input
                        type="text"
                        autoFocus
                        value={el.text || ''}
                        onChange={(e) => {
                          const val = e.target.value;
                          setElements((prev) =>
                            prev.map((item) => (item.id === el.id ? { ...item, text: val } : item))
                          );
                        }}
                        onBlur={() => setEditingTextId(null)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === 'Escape') {
                            setEditingTextId(null);
                          }
                        }}
                        style={{
                          fontSize: `${scaledFontSize}px`,
                          color: el.color || '#0f172a',
                          fontWeight: el.isBold ? 'bold' : 'normal',
                          lineHeight: 1.05,
                        }}
                        className="bg-white/90 outline-none border-0 p-0 m-0 min-w-[60px]"
                      />
                    ) : (
                      <span
                        style={{
                          fontSize: `${scaledFontSize}px`,
                          color: el.color || '#0f172a',
                          fontWeight: el.isBold ? 'bold' : 'normal',
                          lineHeight: 1.05,
                          fontFamily: 'Helvetica, Arial, sans-serif',
                        }}
                        className="block pointer-events-none select-none"
                      >
                        {el.text}
                      </span>
                    )}

                    <button
                      type="button"
                      onPointerDown={(e) => e.stopPropagation()}
                      onClick={(e) => {
                        e.stopPropagation();
                        setElements((prev) => prev.filter((item) => item.id !== el.id));
                        setSelectedId(null);
                      }}
                      className={`absolute -top-3 -right-3 p-1 bg-rose-500 text-white rounded-full shadow transition cursor-pointer ${
                        isSelected ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                      title="Delete item"
                    >
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-slate-400 px-1">
            <span>File: {file.name}</span>
            <button
              type="button"
              onClick={() => setFile(null)}
              className="text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
            >
              Change file
            </button>
          </div>
        </div>
      )}

      {/* Signature Modal */}
      {showSigModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 animate-in fade-in zoom-in-95 space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-bold text-slate-800">Create Signature</h3>
              <div className="flex items-center gap-1.5">
                {(['#0f172a', '#1d4ed8', '#0369a1'] as const).map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => setInkColor(col)}
                    style={{ backgroundColor: col }}
                    className={`w-5 h-5 rounded-full cursor-pointer transition ${
                      inkColor === col ? 'ring-2 ring-offset-2 ring-blue-500 scale-110' : ''
                    }`}
                    title="Signature ink color"
                  />
                ))}
              </div>
            </div>

            <div className="flex border-b border-slate-200 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setSigMode('draw')}
                className={`flex-1 py-2 text-center border-b-2 transition cursor-pointer ${
                  sigMode === 'draw' ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-500'
                }`}
              >
                Draw
              </button>
              <button
                type="button"
                onClick={() => setSigMode('type')}
                className={`flex-1 py-2 text-center border-b-2 transition cursor-pointer ${
                  sigMode === 'type' ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-500'
                }`}
              >
                Type
              </button>
              <button
                type="button"
                onClick={() => setSigMode('upload')}
                className={`flex-1 py-2 text-center border-b-2 transition cursor-pointer ${
                  sigMode === 'upload' ? 'border-blue-500 text-blue-600' : 'border-transparent text-slate-500'
                }`}
              >
                Upload
              </button>
            </div>

            {sigMode === 'draw' && (
              <div>
                <canvas
                  ref={sigCanvasRef}
                  width={420}
                  height={160}
                  onPointerDown={startDrawing}
                  onPointerMove={draw}
                  onPointerUp={stopDrawing}
                  onPointerCancel={stopDrawing}
                  style={{ touchAction: 'none' }}
                  className="border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 cursor-crosshair w-full"
                />
                <div className="flex justify-between items-center mt-2 text-xs text-slate-500">
                  <span>Sign using mouse, touch, or stylus</span>
                  <button type="button" onClick={clearCanvas} className="text-rose-500 hover:underline cursor-pointer">
                    Clear
                  </button>
                </div>
              </div>
            )}

            {sigMode === 'type' && (
              <div className="space-y-3">
                <input
                  type="text"
                  placeholder="Type your full name"
                  value={typedName}
                  onChange={(e) => setTypedName(e.target.value)}
                  className="w-full px-4 py-2 border border-slate-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                />
                <div className="flex gap-2">
                  {[
                    { label: 'Classic', font: '"Pacifico", cursive' as const },
                    { label: 'Handwritten', font: '"Caveat", cursive' as const },
                    { label: 'Formal', font: 'Georgia, serif' as const },
                  ].map((opt) => (
                    <button
                      key={opt.label}
                      type="button"
                      onClick={() => setTypedFont(opt.font)}
                      className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer ${
                        typedFont === opt.font
                          ? 'border-blue-500 bg-blue-50 text-blue-700'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
                <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 text-center min-h-[82px] flex items-center justify-center">
                  <span className="text-4xl" style={{ fontFamily: typedFont, color: inkColor }}>
                    {typedName || 'John Doe'}
                  </span>
                </div>
              </div>
            )}

            {sigMode === 'upload' && (
              <div className="py-6 text-center border-2 border-dashed border-slate-300 rounded-xl bg-slate-50 space-y-3">
                <Upload className="w-8 h-8 text-blue-500 mx-auto" />
                <p className="text-xs text-slate-600">Upload a PNG or JPG image of your handwritten signature</p>
                <input
                  ref={sigUploadRef}
                  type="file"
                  accept="image/*"
                  onChange={handleUploadSignature}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => sigUploadRef.current?.click()}
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-lg cursor-pointer"
                >
                  Choose Signature Image
                </button>
              </div>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowSigModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Cancel
              </button>
              {sigMode !== 'upload' && (
                <button
                  type="button"
                  onClick={addSignature}
                  className="px-5 py-2 text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white rounded-lg shadow-sm cursor-pointer"
                >
                  Adopt &amp; Place
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
