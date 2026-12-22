import React from 'react';
import {
  ArrowLeft,
  ShieldCheck,
  Cpu,
  WifiOff,
  Lock,
  CheckCircle2,
  Mail,
  Layers,
  Terminal,
} from 'lucide-react';
import { handleSpaNavigation } from '../utils/spaLink';

interface InfoPageProps {
  mode: 'about' | 'privacy-security';
  onBack: () => void;
  onSelectTool: (toolId: string) => void;
}

export const InfoPage: React.FC<InfoPageProps> = ({ mode, onBack, onSelectTool }) => {
  if (mode === 'about') {
    return (
      <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">
        <button
          onClick={onBack}
          className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" /> Back to all tools
        </button>

        <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-sm space-y-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-700 bg-cyan-50 px-3 py-1 rounded-full">
              About EditEverything
            </span>
            <h1 className="text-3xl sm:text-4xl font-black text-slate-800 mt-3">
              Built for Fast, Private PDF &amp; Image Editing in Your Browser
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
              EditEverything (<strong>editeverything.online</strong>) is an independent suite of <strong>26 free client-side PDF and image tools</strong> created by <strong>Prakhar Rai</strong> in India. Instead of uploading bank statements, exam photos, signatures, or legal agreements to remote cloud queues, every operation runs locally inside your browser tab via WebAssembly and HTML5 Canvas.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <Layers className="w-5 h-5 text-cyan-600 mb-2" />
              <div className="text-xl font-black text-slate-800">26 Free Tools</div>
              <p className="text-xs text-slate-600 mt-1">No daily cap paywalls, no login wall, no exported watermarks.</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <Cpu className="w-5 h-5 text-teal-600 mb-2" />
              <div className="text-xl font-black text-slate-800">WASM + Canvas</div>
              <p className="text-xs text-slate-600 mt-1">Powered locally by PDF.js, pdf-lib, Tesseract.js OCR, and Canvas 2D.</p>
            </div>
            <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
              <ShieldCheck className="w-5 h-5 text-emerald-600 mb-2" />
              <div className="text-xl font-black text-slate-800">Zero Uploads</div>
              <p className="text-xs text-slate-600 mt-1">Sensitive contracts, signatures, and IDs stay in local browser RAM.</p>
            </div>
          </div>

          <div className="space-y-3 pt-2">
            <h2 className="text-xl font-bold text-slate-800">What Makes EditEverything Different</h2>
            <ul className="space-y-2 text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-1" />
                <span><strong>In-Place Image OCR Editor (<a href="/image-text-editor" onClick={(e) => handleSpaNavigation(e, () => onSelectTool('image-text-editor'))} className="text-cyan-700 font-semibold hover:underline">/image-text-editor</a>):</strong> Edit text directly inside JPG/PNG screenshots while matching backdrop colors.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-1" />
                <span><strong>Dark PDF Inverter (<a href="/invert-pdf" onClick={(e) => handleSpaNavigation(e, () => onSelectTool('invert-pdf'))} className="text-cyan-700 font-semibold hover:underline">/invert-pdf</a>):</strong> Clean dark lecture slides to crisp printable white paper while preserving photos.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-1" />
                <span><strong>Passport &amp; Exam Photo Prep (<a href="/exam-photo-resizer" onClick={(e) => handleSpaNavigation(e, () => onSelectTool('exam-photo-resizer'))} className="text-cyan-700 font-semibold hover:underline">/exam-photo-resizer</a>):</strong> Hit strict 20 KB / 50 KB portal caps, whiten signature shadows, and strip EXIF/GPS data.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-teal-600 shrink-0 mt-1" />
                <span><strong>Document Conversion &amp; Pagination Suite:</strong> Convert locally between <a href="/pdf-to-images" onClick={(e) => handleSpaNavigation(e, () => onSelectTool('pdf-to-images'))} className="text-cyan-700 font-semibold hover:underline">PDF to JPG / PNG</a>, <a href="/images-to-pdf" onClick={(e) => handleSpaNavigation(e, () => onSelectTool('images-to-pdf'))} className="text-cyan-700 font-semibold hover:underline">JPG to PDF</a>, and <a href="/pdf-to-text" onClick={(e) => handleSpaNavigation(e, () => onSelectTool('pdf-to-text'))} className="text-cyan-700 font-semibold hover:underline">PDF to Text</a>, or apply <a href="/page-numbers" onClick={(e) => handleSpaNavigation(e, () => onSelectTool('page-numbers'))} className="text-cyan-700 font-semibold hover:underline">Page Numbers</a> and <a href="/bates-numbering" onClick={(e) => handleSpaNavigation(e, () => onSelectTool('bates-numbering'))} className="text-cyan-700 font-semibold hover:underline">Bates Numbering</a> offline.</span>
              </li>
            </ul>
          </div>

          <div className="pt-4 border-t border-slate-100 space-y-3 text-xs sm:text-sm text-slate-600">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-cyan-600" />
                <span>Questions, feedback, or bug reports: <a href="mailto:raiprakhar0123@gmail.com" className="text-cyan-700 font-bold hover:underline">raiprakhar0123@gmail.com</a></span>
              </div>
              <a
                href="/privacy-security"
                onClick={(e) => handleSpaNavigation(e, () => onSelectTool('privacy-security'))}
                className="text-cyan-700 font-bold hover:underline"
              >
                Read Zero-Upload Privacy Verification Guide &rarr;
              </a>
            </div>
            <div className="flex flex-wrap items-center gap-3 text-xs">
              <span className="font-bold text-slate-500 uppercase tracking-wider">Verified Profiles:</span>
              <a href="https://github.com/iPrakharRai/EditEverything" target="_blank" rel="noopener noreferrer" className="text-cyan-700 font-semibold hover:underline">GitHub Repository</a>
              <span>&bull;</span>
              <a href="https://www.producthunt.com/@iprakhar_rai" target="_blank" rel="noopener noreferrer" className="text-cyan-700 font-semibold hover:underline">Product Hunt</a>
              <span>&bull;</span>
              <a href="https://www.saashub.com/editeverything-online-alternatives" target="_blank" rel="noopener noreferrer" className="text-cyan-700 font-semibold hover:underline">SaaSHub</a>
              <span>&bull;</span>
              <a href="https://www.indiehackers.com/Prakhar_Rai" target="_blank" rel="noopener noreferrer" className="text-cyan-700 font-semibold hover:underline">Indie Hackers</a>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-8">
      <button
        onClick={onBack}
        className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" /> Back to all tools
      </button>

      <div className="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-sm space-y-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full">
            Privacy &amp; Security Architecture
          </span>
          <h1 className="text-3xl sm:text-4xl font-black text-slate-800 mt-3">
            Zero-Upload Browser Processing &amp; Transparent Telemetry
          </h1>
          <p className="text-sm sm:text-base text-slate-600 mt-3 leading-relaxed">
            EditEverything never transmits your uploaded PDFs, photos, signatures, or passwords to any backend server. All parsing, OCR, compression, encryption, and rendering execute inside local browser memory.
          </p>
        </div>

        <div className="p-5 bg-cyan-50 border border-cyan-200 rounded-2xl space-y-3">
          <h2 className="text-base sm:text-lg font-bold text-slate-800 flex items-center gap-2">
            <Terminal className="w-5 h-5 text-cyan-700" />
            How to Verify Zero File Uploads Yourself (30 Seconds)
          </h2>
          <ol className="list-decimal pl-5 space-y-1.5 text-xs sm:text-sm text-slate-700">
            <li>Open any tool (such as <a href="/edit" onClick={(e) => handleSpaNavigation(e, () => onSelectTool('edit'))} className="text-cyan-800 font-bold hover:underline">/edit</a> or <a href="/exam-photo-resizer" onClick={(e) => handleSpaNavigation(e, () => onSelectTool('exam-photo-resizer'))} className="text-cyan-800 font-bold hover:underline">/exam-photo-resizer</a>) and press <strong>F12</strong> &rarr; select the <strong>Network</strong> tab.</li>
            <li>Or simply switch your device to <strong>Offline / Airplane Mode</strong> once the page finishes loading.</li>
            <li>Upload a test PDF or image, apply edits or compression, and download—notice <strong>zero HTTP POST requests containing your file bytes</strong> occur.</li>
          </ol>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2">
            <WifiOff className="w-5 h-5 text-emerald-600" />
            <h2 className="font-bold text-sm text-slate-800">What Stays Strictly Local</h2>
            <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
              <li>All uploaded PDFs, PNG/JPG images, and outputs</li>
              <li>Drawn, typed, or uploaded signatures &amp; form values</li>
              <li>PDF encryption/decryption passwords</li>
              <li>Tesseract.js WASM OCR text extraction</li>
            </ul>
          </div>
          <div className="p-5 rounded-2xl border border-slate-200 bg-slate-50/70 space-y-2">
            <Lock className="w-5 h-5 text-cyan-600" />
            <h2 className="font-bold text-sm text-slate-800">Honest Analytics &amp; Local Storage Disclosure</h2>
            <ul className="text-xs text-slate-600 space-y-1 list-disc pl-4">
              <li><code>editeverything_lang</code> in <code>localStorage</code> remembers your UI language.</li>
              <li>Production pages use Google Analytics 4 (<code>G-L3L9B115H1</code>) only for anonymous aggregate page views and upload/download counts—never file contents or document text.</li>
              <li>No file storage servers, databases, or third-party AI upload queues exist.</li>
            </ul>
          </div>
        </div>

        <div className="pt-4 border-t border-slate-100 text-xs sm:text-sm text-slate-600">
          Privacy questions or compliance requests? Contact <a href="mailto:raiprakhar0123@gmail.com" className="text-cyan-700 font-bold hover:underline">raiprakhar0123@gmail.com</a>.
        </div>
      </div>
    </div>
  );
};
