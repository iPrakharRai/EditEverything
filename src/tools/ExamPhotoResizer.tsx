import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Camera,
  CheckCircle2,
  Download,
  FileImage,
  Grid,
  Loader2,
  RotateCw,
  ShieldCheck,
  SlidersHorizontal,
  Sparkles,
  AlertCircle,
} from 'lucide-react';
import { FileDropzone } from '../components/FileDropzone';
import { downloadBlob } from '../utils/pdfProcessor';
import { isImageFile } from '../utils/imageCompressor';
import {
  ExamPhotoResult,
  FitMode,
  PHOTO_SIGNATURE_PRESETS,
  PhotoPrepMode,
  generatePrintablePhotoSheet,
  processExamPhoto,
} from '../utils/examPhotoProcessor';

interface ExamPhotoResizerProps {
  onBack: () => void;
}

const KB_CHIPS = [15, 20, 50, 100, 200];

export const ExamPhotoResizer: React.FC<ExamPhotoResizerProps> = ({ onBack }) => {
  const [file, setFile] = useState<{ name: string; bytes: Uint8Array } | null>(null);
  const [presetId, setPresetId] = useState<string>('upsc-ssc-photo');
  const [width, setWidth] = useState<number>(200);
  const [height, setHeight] = useState<number>(230);
  const [maxKb, setMaxKb] = useState<number>(48);
  const [mode, setMode] = useState<PhotoPrepMode>('photo');
  const [fit, setFit] = useState<FitMode>('cover');
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);
  const [zoom, setZoom] = useState<number>(1);
  const [offsetX, setOffsetX] = useState<number>(0);
  const [offsetY, setOffsetY] = useState<number>(0);
  const [cleanBackground, setCleanBackground] = useState<boolean>(false);
  const [cleanThreshold, setCleanThreshold] = useState<number>(170);

  const [result, setResult] = useState<ExamPhotoResult | null>(null);
  const [isProcessing, setIsProcessing] = useState<boolean>(false);
  const [isGeneratingSheet, setIsGeneratingSheet] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const runCounterRef = useRef(0);

  const applyPreset = (id: string) => {
    const preset = PHOTO_SIGNATURE_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    setPresetId(preset.id);
    setWidth(preset.width);
    setHeight(preset.height);
    setMaxKb(preset.maxKb);
    setMode(preset.mode);
    setFit(preset.fit);
    setCleanThreshold(preset.cleanThreshold);
    setCleanBackground(preset.mode !== 'photo');
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
  };

  const handleFileLoaded = (loaded: { name: string; bytes: Uint8Array }) => {
    if (!isImageFile(loaded)) {
      setErrorMsg('Please upload a JPG, PNG, WebP, or BMP image file.');
      return;
    }
    setErrorMsg(null);
    setResult(null);
    setRotation(0);
    setZoom(1);
    setOffsetX(0);
    setOffsetY(0);
    setFile(loaded);
  };

  useEffect(() => {
    if (!file) return;
    const currentRun = ++runCounterRef.current;
    setIsProcessing(true);

    const timer = window.setTimeout(async () => {
      try {
        const res = await processExamPhoto(file.bytes, {
          width,
          height,
          maxKb,
          mode,
          fit,
          rotation,
          zoom,
          offsetX,
          offsetY,
          cleanBackground,
          cleanThreshold,
        });
        if (runCounterRef.current !== currentRun) return;
        setResult(res);
        setErrorMsg(null);
      } catch (err: any) {
        if (runCounterRef.current !== currentRun) return;
        setErrorMsg(err?.message || 'Could not process image. Please try another photo.');
      } finally {
        if (runCounterRef.current === currentRun) {
          setIsProcessing(false);
        }
      }
    }, 90);

    return () => window.clearTimeout(timer);
  }, [
    file,
    width,
    height,
    maxKb,
    mode,
    fit,
    rotation,
    zoom,
    offsetX,
    offsetY,
    cleanBackground,
    cleanThreshold,
  ]);

  const handleDownloadResult = () => {
    if (!file || !result) return;
    const baseName = file.name.replace(/\.[^/.]+$/, '');
    downloadBlob(result.bytes, `${baseName}_${result.width}x${result.height}.${result.extension}`, result.mimeType);
  };

  const handleDownloadSheet = async (format: 'jpg' | 'pdf') => {
    if (!file || !result) return;
    setIsGeneratingSheet(true);
    try {
      const sheetBytes = await generatePrintablePhotoSheet(result.dataUrl, format);
      const baseName = file.name.replace(/\.[^/.]+$/, '');
      downloadBlob(
        sheetBytes,
        `${baseName}_4x6_sheet.${format}`,
        format === 'pdf' ? 'application/pdf' : 'image/jpeg'
      );
    } catch (err: any) {
      setErrorMsg(err?.message || 'Failed to generate printable 4x6 sheet.');
    } finally {
      setIsGeneratingSheet(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-6 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to all tools
      </button>

      <div className="text-center mb-8">
        <div className="w-12 h-12 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto mb-3 shadow-sm">
          <Camera className="w-6 h-6" />
        </div>
        <h2 className="text-3xl font-extrabold text-slate-800">
          Passport, Exam Photo &amp; Signature Prep
        </h2>
        <p className="text-sm text-slate-500 mt-1 max-w-xl mx-auto">
          Resize photos &amp; signatures to exact dimensions and KB limits (20 KB, 50 KB), whiten paper backgrounds, strip EXIF data, and export printable 4&times;6 sheets locally.
        </p>
      </div>

      {/* Preset Quick Bar */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 mb-6">
        {PHOTO_SIGNATURE_PRESETS.map((preset) => {
          const active = presetId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => applyPreset(preset.id)}
              className={`p-3 rounded-xl border text-left transition cursor-pointer ${
                active
                  ? 'border-teal-500 bg-teal-50/70 ring-2 ring-teal-500/20 shadow-xs'
                  : 'border-slate-200 bg-white hover:border-teal-300 hover:bg-slate-50'
              }`}
            >
              <div className="text-xs font-bold text-slate-800 leading-tight">{preset.label}</div>
              <div className="text-[11px] text-slate-500 mt-1 leading-snug">{preset.sublabel}</div>
            </button>
          );
        })}
      </div>

      {errorMsg && (
        <div className="mb-5 p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2.5 text-rose-800 text-xs font-medium">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!file ? (
        <FileDropzone
          onFileLoaded={handleFileLoaded}
          accept="image/*,.png,.jpg,.jpeg,.webp,.bmp"
          isImageMode={true}
          title="Upload Portrait Photo or Handwritten Signature"
          subtitle="Runs 100% in your browser. Photos, signatures, and ID images never leave your device."
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Left Controls */}
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-sm font-bold text-slate-800 truncate max-w-xs">{file.name}</h3>
                <p className="text-xs text-slate-400">Original: {(file.bytes.byteLength / 1024).toFixed(1)} KB</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setFile(null);
                  setResult(null);
                  setErrorMsg(null);
                }}
                className="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
              >
                Change image
              </button>
            </div>

            {/* Output Type */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
                Mode &amp; Output Format
              </label>
              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setPresetId('custom');
                    setMode('photo');
                    setCleanBackground(false);
                  }}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold cursor-pointer transition ${
                    mode === 'photo'
                      ? 'border-teal-500 bg-teal-50 text-teal-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  ID / Passport JPG
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPresetId('custom');
                    setMode('signature');
                    setCleanBackground(true);
                    setFit('contain');
                  }}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold cursor-pointer transition ${
                    mode === 'signature'
                      ? 'border-teal-500 bg-teal-50 text-teal-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Signature White JPG
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setPresetId('custom');
                    setMode('signature-png');
                    setCleanBackground(true);
                    setFit('contain');
                  }}
                  className={`py-2 px-3 rounded-xl border text-xs font-bold cursor-pointer transition ${
                    mode === 'signature-png'
                      ? 'border-teal-500 bg-teal-50 text-teal-800'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Transparent PNG
                </button>
              </div>
            </div>

            {/* Dimensions & KB Target */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Width (px)
                </label>
                <input
                  type="number"
                  min={32}
                  max={2400}
                  value={width}
                  onChange={(e) => {
                    setPresetId('custom');
                    setWidth(Math.max(32, Math.min(2400, Number(e.target.value) || 200)));
                  }}
                  className="w-full px-3 py-2 text-sm font-semibold text-slate-800 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Height (px)
                </label>
                <input
                  type="number"
                  min={32}
                  max={2400}
                  value={height}
                  onChange={(e) => {
                    setPresetId('custom');
                    setHeight(Math.max(32, Math.min(2400, Number(e.target.value) || 230)));
                  }}
                  className="w-full px-3 py-2 text-sm font-semibold text-slate-800 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none"
                />
              </div>
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
                  Max File Size (KB)
                </label>
                <input
                  type="number"
                  min={5}
                  max={1000}
                  disabled={mode === 'signature-png'}
                  value={maxKb}
                  onChange={(e) => {
                    setPresetId('custom');
                    setMaxKb(Math.max(5, Math.min(1000, Number(e.target.value) || 50)));
                  }}
                  className="w-full px-3 py-2 text-sm font-semibold text-slate-800 border border-slate-200 rounded-xl focus:ring-2 focus:ring-teal-500 outline-none disabled:opacity-50"
                />
              </div>
            </div>

            {mode !== 'signature-png' && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-semibold text-slate-400 mr-1">Quick Cap:</span>
                {KB_CHIPS.map((kb) => (
                  <button
                    key={kb}
                    type="button"
                    onClick={() => {
                      setPresetId('custom');
                      setMaxKb(kb);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition ${
                      maxKb === kb
                        ? 'bg-teal-600 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    &le; {kb} KB
                  </button>
                ))}
              </div>
            )}

            {/* Framing & Rotation */}
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-100 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-teal-600" />
                  Framing &amp; Crop
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setFit(fit === 'cover' ? 'contain' : 'cover')}
                    className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                  >
                    Fit: {fit === 'cover' ? 'Fill Crop' : 'Fit Whole Image'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setRotation((((rotation + 90) % 360) as 0 | 90 | 180 | 270))}
                    className="px-2.5 py-1 bg-white border border-slate-200 rounded-lg text-[11px] font-semibold text-slate-700 hover:bg-slate-100 flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCw className="w-3 h-3" />
                    <span>Rotate ({rotation}&deg;)</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                    <span>Zoom</span>
                    <span>{zoom.toFixed(2)}x</span>
                  </label>
                  <input
                    type="range"
                    min={0.7}
                    max={2.5}
                    step={0.05}
                    value={zoom}
                    onChange={(e) => setZoom(parseFloat(e.target.value))}
                    className="w-full accent-teal-600"
                  />
                </div>
                <div>
                  <label className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                    <span>Shift X</span>
                    <span>{offsetX}%</span>
                  </label>
                  <input
                    type="range"
                    min={-80}
                    max={80}
                    step={2}
                    value={offsetX}
                    onChange={(e) => setOffsetX(parseInt(e.target.value, 10))}
                    className="w-full accent-teal-600"
                  />
                </div>
                <div>
                  <label className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                    <span>Shift Y</span>
                    <span>{offsetY}%</span>
                  </label>
                  <input
                    type="range"
                    min={-80}
                    max={80}
                    step={2}
                    value={offsetY}
                    onChange={(e) => setOffsetY(parseInt(e.target.value, 10))}
                    className="w-full accent-teal-600"
                  />
                </div>
              </div>
            </div>

            {/* Paper Shadow Remover / Ink Enhancer */}
            <div className="p-4 bg-cyan-50/50 rounded-xl border border-cyan-100 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-cyan-600" />
                    Signature &amp; Paper Shadow Cleaner
                  </span>
                  <p className="text-[11px] text-slate-500">
                    Turns gray camera shadows pure white &amp; boosts ink sharpness
                  </p>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={cleanBackground || mode !== 'photo'}
                    onChange={(e) => setCleanBackground(e.target.checked)}
                    disabled={mode !== 'photo'}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-300 peer-checked:bg-teal-600 rounded-full after:content-[''] after:absolute after:top-0.5 after:left-0.5 after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:translate-x-4" />
                </label>
              </div>

              {(cleanBackground || mode !== 'photo') && (
                <div>
                  <label className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1">
                    <span>White Cutoff Threshold (lower = cleaner paper, higher = keeps light ink)</span>
                    <span>{cleanThreshold}</span>
                  </label>
                  <input
                    type="range"
                    min={110}
                    max={235}
                    step={1}
                    value={cleanThreshold}
                    onChange={(e) => setCleanThreshold(parseInt(e.target.value, 10))}
                    className="w-full accent-cyan-600"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Right Live Preview & Export */}
          <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 p-5 sm:p-6 shadow-sm flex flex-col justify-between space-y-5">
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Live Output Preview
                </h3>
                {isProcessing && (
                  <span className="text-[11px] font-semibold text-teal-600 flex items-center gap-1">
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    Optimizing...
                  </span>
                )}
              </div>

              <div
                className="rounded-xl border border-slate-200 min-h-[240px] flex items-center justify-center p-4 overflow-hidden"
                style={{
                  backgroundImage:
                    mode === 'signature-png'
                      ? 'linear-gradient(45deg, #f1f5f9 25%, transparent 25%), linear-gradient(-45deg, #f1f5f9 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #f1f5f9 75%), linear-gradient(-45deg, transparent 75%, #f1f5f9 75%)'
                      : undefined,
                  backgroundSize: mode === 'signature-png' ? '16px 16px' : undefined,
                  backgroundPosition: mode === 'signature-png' ? '0 0, 0 8px, 8px -8px, -8px 0px' : undefined,
                  backgroundColor: mode === 'signature-png' ? '#ffffff' : '#f8fafc',
                }}
              >
                {result ? (
                  <img
                    src={result.dataUrl}
                    alt="Processed exam photo preview"
                    className="max-h-64 max-w-full object-contain rounded shadow-sm border border-slate-200/80"
                  />
                ) : (
                  <Loader2 className="w-6 h-6 animate-spin text-teal-500" />
                )}
              </div>

              {result && (
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                      Output File Size
                    </div>
                    <div className="text-lg font-extrabold text-emerald-950 mt-0.5">
                      {result.sizeKb} KB
                    </div>
                    <div className="text-[11px] text-emerald-700">
                      {result.sizeBytes.toLocaleString()} bytes
                    </div>
                  </div>

                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl">
                    <div className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                      Dimensions &amp; Privacy
                    </div>
                    <div className="text-lg font-extrabold text-slate-800 mt-0.5">
                      {result.width}&times;{result.height}
                    </div>
                    <div className="text-[11px] text-emerald-700 font-semibold flex items-center gap-1">
                      <ShieldCheck className="w-3.5 h-3.5" />
                      <span>EXIF/GPS Stripped</span>
                    </div>
                  </div>
                </div>
              )}

              {result && (
                <div className="flex flex-wrap gap-2 text-[11px] font-semibold">
                  {result.hitTargetLimit ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Strictly under {maxKb} KB limit
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
                      Best achievable size for PNG / dimensions
                    </span>
                  )}
                </div>
              )}
            </div>

            <div className="space-y-2.5 pt-2 border-t border-slate-100">
              <button
                type="button"
                onClick={handleDownloadResult}
                disabled={!result || isProcessing}
                className="w-full py-3 px-4 bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold text-sm rounded-xl shadow-md flex items-center justify-center gap-2 transition cursor-pointer active:scale-95"
              >
                <Download className="w-4 h-4" />
                <span>
                  Download {result ? `${result.extension.toUpperCase()} (${result.sizeKb} KB)` : 'Processed Image'}
                </span>
              </button>

              {mode === 'photo' && (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => handleDownloadSheet('jpg')}
                    disabled={!result || isProcessing || isGeneratingSheet}
                    className="py-2 px-3 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <Grid className="w-3.5 h-3.5 text-teal-600" />
                    <span>4&times;6 Sheet (JPG)</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDownloadSheet('pdf')}
                    disabled={!result || isProcessing || isGeneratingSheet}
                    className="py-2 px-3 bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-700 font-semibold text-xs rounded-xl flex items-center justify-center gap-1.5 transition cursor-pointer"
                  >
                    <FileImage className="w-3.5 h-3.5 text-teal-600" />
                    <span>4&times;6 Sheet (PDF)</span>
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
