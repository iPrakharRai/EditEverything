export interface ToolGuideContent {
  summary: string;
  howTo: [string, string, string];
  useCases: string[];
  faqs: Array<{ q: string; a: string }>;
  related: Array<{ id: string; label: string }>;
}

const DEFAULT_GUIDE: ToolGuideContent = {
  summary:
    'Processed 100% locally inside your web browser using WebAssembly and HTML5 Canvas. Your PDFs and images remain on your device with zero server uploads, no account sign-up, and no output watermarks.',
  howTo: [
    'Upload or drag-and-drop your PDF or image into the workspace above.',
    'Configure your preferred tool options with real-time browser preview.',
    'Export and download your final clean document immediately with zero watermarks.',
  ],
  useCases: [
    'Processing sensitive tax returns, bank statements, contracts, or ID documents privately.',
    'Preparing files cleanly without hitting daily task paywalls or signup walls.',
  ],
  faqs: [
    {
      q: 'Are my files uploaded to a server?',
      a: 'No. Every byte is processed inside your own browser memory via JavaScript, WebAssembly, and HTML5 Canvas.',
    },
    {
      q: 'How large of a PDF can I process?',
      a: 'Browser memory handles most PDFs up to 200 pages smoothly on desktop and mobile devices.',
    },
  ],
  related: [
    { id: 'compress', label: 'Compress PDF & Images' },
    { id: 'edit', label: 'PDF Editor' },
    { id: 'privacy-security', label: 'Zero-Upload Privacy Proof' },
  ],
};

export const TOOL_GUIDES: Record<string, ToolGuideContent> = {
  'edit': {
    summary:
      'Edit existing PDF text inline, place annotations, draw shapes, highlight clauses, insert images, and add electronic signatures directly inside your browser without uploading contracts or resumes.',
    howTo: [
      'Upload your PDF or load one of the built-in sample documents directly in your browser.',
      'Click any existing text block to edit wording, font style, size, or color, or pick Signature/Annotate tools.',
      'Click Save and Download to write modifications into a clean downloadable PDF.',
    ],
    useCases: [
      'Updating dates, typos, or amounts on invoices, offer letters, and resumes without rebuilding the layout.',
      'Annotating, highlighting, and adding notes to agreements privately offline.',
    ],
    faqs: [
      {
        q: 'Does EditEverything add a watermark to edited PDFs?',
        a: 'No. Edited PDFs export clean and watermark-free with no signup required.',
      },
      {
        q: 'Can I verify that my contract stays on my computer?',
        a: 'Yes. Open Chrome DevTools (F12 -> Network tab) while uploading and saving—zero file bytes leave your device.',
      },
    ],
    related: [
      { id: 'fill-sign', label: 'Fill & Sign PDF & Images' },
      { id: 'whiteout', label: 'Whiteout & Redact' },
      { id: 'flatten', label: 'Flatten PDF' },
    ],
  },
  'image-text-editor': {
    summary:
      'Detect words and coordinates inside JPG, PNG, WebP, or scanned screenshots using local Tesseract.js WebAssembly OCR, match surrounding colors and styling, edit text in place, and export cleanly.',
    howTo: [
      'Upload any screenshot, receipt, certificate, or scanned document image.',
      'Wait a few seconds while in-browser OCR maps bounding boxes, font sizes, and background colors.',
      'Click any recognized text phrase to change wording or formatting, then download PNG, JPG, or PDF.',
    ],
    useCases: [
      'Fixing typos inside exported infographics, screenshots, and scanned flyers when you lack the source file.',
      'Updating dates or names on templates locally without sending images to cloud AI APIs.',
    ],
    faqs: [
      {
        q: 'How does in-place image text editing work?',
        a: 'Local Tesseract.js OCR extracts word coordinates while canvas color sampling fills the original backdrop cleanly before rendering your updated text.',
      },
      {
        q: 'Are scanned photos uploaded to remote AI models?',
        a: 'No. Tesseract WebAssembly runs strictly in your browser tab after downloading language data locally.',
      },
    ],
    related: [
      { id: 'ocr', label: 'OCR Searchable PDF' },
      { id: 'exam-photo-resizer', label: 'Passport & Exam Photo Prep' },
      { id: 'fill-sign', label: 'Fill & Sign Images' },
    ],
  },
  'invert-pdf': {
    summary:
      'Transform black-background lecture slides, night-mode notes, and dark PDFs into clean white paper with crisp black text while intelligently preserving embedded photos and full-color diagrams.',
    howTo: [
      'Upload your dark-mode PDF or black-background slide deck (or test the Demo dark PDF).',
      'Preview the Smart Color-Aware Inversion live and tune ink-saving threshold options if needed.',
      'Download a crisp, printer-ready white-background PDF or PNG.',
    ],
    useCases: [
      'Printing dark-theme university lecture slides or engineering notes without draining black toner.',
      'Making night-mode e-books easier to read and highlight cleanly on paper or tablets.',
    ],
    faqs: [
      {
        q: 'Will inverting dark pages ruin color photos or diagrams?',
        a: 'Smart inversion keeps chromatic saturation intact for embedded images while converting dark gray/black slides to white paper.',
      },
      {
        q: 'Does dark-mode inversion work on scanned images too?',
        a: 'Yes. Upload dark-background PDFs, JPGs, or PNGs and export as either clean PDF or PNG.',
      },
    ],
    related: [
      { id: 'grayscale', label: 'Grayscale PDF' },
      { id: 'compress', label: 'Compress PDF & Images' },
      { id: 'ocr', label: 'OCR Searchable PDF' },
    ],
  },
  'exam-photo-resizer': {
    summary:
      'Prepare passport photos (35x45 mm), US/Global visas (2x2"), and Indian competitive exam photos & signatures (UPSC, SSC, NEET, JEE, IBPS) strictly under 20 KB or 50 KB limits, with paper shadow whitening, automatic EXIF/GPS stripping, and 4x6 printable sheets.',
    howTo: [
      'Pick a preset (Exam Photo 20-50 KB, Passport 35x45 mm, Exam Signature 10-20 KB, or Transparent PNG) or enter custom pixels.',
      'Upload your portrait or smartphone signature photo, adjust zoom/shift or white paper threshold to clear shadows.',
      'Download the exact-KB EXIF-stripped JPG/PNG or a 4x6 inch printable sheet (JPG or PDF).',
    ],
    useCases: [
      'Meeting strict 10-20 KB signature and 20-50 KB portrait upload limits on UPSC, SSC, JEE, NEET, and IBPS portals.',
      'Cleaning gray camera shadows off handwritten signatures to crisp #FFFFFF white or transparent PNG without watermarks.',
      'Removing hidden camera GPS and device EXIF metadata before submitting ID photos online.',
    ],
    faqs: [
      {
        q: 'Why do exam portals reject photos that look under 50 KB on Windows?',
        a: 'Some older portals measure 1 KB as 1,000 bytes instead of 1,024 bytes. Our compressor targets strictly below targetKB * 1000 bytes so both checks pass.',
      },
      {
        q: 'Are my Aadhaar, passport photo, or signature uploaded anywhere?',
        a: 'Never. All cropping, whitening, and JPEG compression execute 100% inside your browser Canvas memory.',
      },
    ],
    related: [
      { id: 'compress', label: 'Compress PDF & Images' },
      { id: 'fill-sign', label: 'Fill & Sign PDF & Images' },
      { id: 'images-to-pdf', label: 'JPG to PDF' },
    ],
  },
  'compress': {
    summary:
      'Reduce oversized PDF file sizes using clean stream optimization or shrink JPG, PNG, and WebP images strictly under 50 KB in High Compression mode for email attachments and portal uploads.',
    howTo: [
      'Upload a PDF document or JPG/PNG/WebP image file.',
      'Select Recommended compression for balanced clarity or High Compression (under 50 KB for images).',
      'Compare original vs compressed size side-by-side and download immediately.',
    ],
    useCases: [
      'Shrinking scanned certificates and photos under strict 50 KB or 200 KB portal caps.',
      'Compressing multi-page PDF reports for fast email delivery without third-party servers.',
    ],
    faqs: [
      {
        q: 'Does High Compression keep images under 50 KB?',
        a: 'Yes. For images, High Compression binary-searches JPEG/WebP quality and scales only if needed so output stays strictly under 49 KB.',
      },
      {
        q: 'Can I adjust exact pixel dimensions and clean signatures too?',
        a: 'Yes—use our Passport & Exam Photo Prep tool if you need custom pixel dimensions or white-paper signature cleanup.',
      },
    ],
    related: [
      { id: 'exam-photo-resizer', label: 'Passport & Exam Photo Prep' },
      { id: 'grayscale', label: 'Grayscale PDF' },
      { id: 'split', label: 'Split PDF' },
    ],
  },
  'fill-sign': {
    summary:
      'Electronically sign PDF contracts, application forms, and JPG/PNG images in seconds. Draw crisp signatures, pick custom signature fonts, stamp formatted dates, add text/checkmarks, and drag-and-resize items with exact 1:1 coordinate placement.',
    howTo: [
      'Upload any PDF document or JPG/PNG/WebP image you need to fill or sign.',
      'Draw your signature, type it in cursive, upload a signature scan, and place dates or checkmarks anywhere.',
      'Drag or resize elements onto the exact line and download your signed PDF or high-resolution PNG.',
    ],
    useCases: [
      'Signing NDAs, lease agreements, consent forms, and HR onboarding docs without printing and scanning.',
      'Adding a clean transparent signature and date directly onto JPG/PNG screenshots or scanned forms.',
    ],
    faqs: [
      {
        q: 'Can I sign both PDFs and image files?',
        a: 'Yes. Fill & Sign renders real PDF pages via PDF.js and also supports JPG, PNG, WebP, BMP, and GIF images natively.',
      },
      {
        q: 'How do I prevent recipients from moving my signature afterward?',
        a: 'Signatures are embedded directly into the exported PDF/PNG, and you can also pass PDFs through Flatten PDF to lock form fields permanently.',
      },
    ],
    related: [
      { id: 'flatten', label: 'Flatten PDF' },
      { id: 'exam-photo-resizer', label: 'Clean Signature Under 20 KB' },
      { id: 'edit', label: 'PDF Editor' },
    ],
  },
  'ocr': {
    summary:
      'Convert scanned image-only PDFs and document photos (JPG, PNG, WebP) into fully searchable, Ctrl+F enabled PDFs by embedding an invisible selectable text layer locally with Tesseract.js WebAssembly.',
    howTo: [
      'Upload a scanned PDF or photograph of printed text and pick the document language (10 languages supported).',
      'Watch real-time progress while local WASM OCR scans each page and aligns invisible bounding-box text.',
      'Download your Ctrl+F searchable PDF or copy/download the extracted plain text (.txt).',
    ],
    useCases: [
      'Making old scanned invoices, receipts, and legal binders searchable with Ctrl+F and copy-paste.',
      'Converting smartphone document photos into searchable PDFs without cloud OCR subscriptions.',
    ],
    faqs: [
      {
        q: 'Does OCR Searchable PDF change how my scanned pages look?',
        a: 'No. Original page visuals stay untouched; recognized text is written invisibly (opacity 0) directly at each word cluster.',
      },
      {
        q: 'Can I upload a PNG or JPG photo instead of a PDF?',
        a: 'Yes. Uploaded JPG, PNG, WebP, and BMP images are automatically framed onto a clean PDF page before OCR runs.',
      },
    ],
    related: [
      { id: 'pdf-to-text', label: 'PDF to Text' },
      { id: 'image-text-editor', label: 'Edit Text in Image (OCR)' },
      { id: 'compress', label: 'Compress PDF' },
    ],
  },
};

export function getToolGuide(toolId: string): ToolGuideContent {
  return TOOL_GUIDES[toolId] || DEFAULT_GUIDE;
}
