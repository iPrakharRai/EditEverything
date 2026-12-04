import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '../dist');
const indexHtmlPath = path.join(distDir, 'index.html');

const BASE_URL = 'https://www.editeverything.online';

const TOOL_SEO_MAP = {
  'edit': {
    name: 'PDF Editor',
    h1: 'Free Online PDF Editor - Edit Existing Text & Sign',
    title: 'Free Online PDF Editor - Edit Existing Text & Sign | EditEverything',
    description: 'Edit existing text in PDFs directly in your browser. Add annotations, images, shapes, and signatures with complete privacy on EditEverything.',
    canonical: `${BASE_URL}/edit`,
    howTo: [
      'Upload your PDF file using the file dropzone or click "Choose Files".',
      'Click directly on existing text to edit it, or use the top toolbar to add signatures, shapes, and annotations.',
      'Click "Save and Download" to instantly export your edited PDF document.'
    ],
  },
  'invert-pdf': {
    name: 'Invert Dark PDF',
    h1: 'Invert Dark PDF to Clean White Background Online',
    title: 'Invert Dark PDF to Clean White Background Online | EditEverything',
    description: 'Invert black or dark mode PDFs into clean, crisp white documents with sharp black text. Perfect for printing and ink-saving. 100% client-side.',
    canonical: `${BASE_URL}/invert-pdf`,
    howTo: [
      'Upload your dark mode, inverted, or black-background PDF document.',
      'Adjust inversion threshold or ink-saver settings with real-time preview.',
      'Download your printer-friendly, clean white document instantly.'
    ],
  },
  'image-text-editor': {
    name: 'Edit Text in Image (OCR)',
    h1: 'Edit Text in Image Online with AI OCR',
    title: 'Edit Text in Image Online with OCR AI | EditEverything',
    description: 'Edit text inside JPG, PNG, and scanned images in-place using smart OCR recognition. Matches font style, alignment, and formatting automatically.',
    canonical: `${BASE_URL}/image-text-editor`,
    howTo: [
      'Upload any PNG, JPG, or scanned document image.',
      'AI OCR automatically scans character positions, font sizes, and layout.',
      'Click on any text in the image to edit in-place, and download your updated image.'
    ],
  },
  'merge': {
    name: 'Merge PDF',
    h1: 'Merge PDF Files Online Free - Combine Multiple PDFs',
    title: 'Merge PDF Files Online Free - Combine PDFs | EditEverything',
    description: 'Combine multiple PDF documents into a single organized file in seconds. Reorder, drag-and-drop, and merge PDFs securely with zero uploads.',
    canonical: `${BASE_URL}/merge`,
    howTo: [
      'Select two or more PDF files from your computer or mobile device.',
      'Drag and drop document thumbnails into your preferred order.',
      'Click "Merge PDF" to combine all pages into a single organized file.'
    ],
  },
  'split': {
    name: 'Split PDF',
    h1: 'Split PDF Online Free - Separate & Extract PDF Pages',
    title: 'Split PDF Online Free - Extract Pages from PDF | EditEverything',
    description: 'Separate PDF pages or extract custom page ranges into individual documents instantly. Fast, visual, and 100% secure in your browser.',
    canonical: `${BASE_URL}/split`,
    howTo: [
      'Select the PDF file you wish to split or extract pages from.',
      'Choose custom page ranges (e.g. 1-3, 5) or separate every single page.',
      'Click "Split PDF" and download your extracted files individually or as a ZIP.'
    ],
  },
  'compress': {
    name: 'Compress PDF & Images',
    h1: 'Compress PDF & Images Online Free - Under 50 KB',
    title: 'Compress PDF & Images Online - Under 50 KB Free | EditEverything',
    description: 'Reduce PDF file size or compress JPG, PNG, and WebP images under 50 KB with High Compression. 100% private in your browser.',
    canonical: `${BASE_URL}/compress`,
    howTo: [
      'Upload the PDF document or JPG/PNG/WebP image you want to optimize and shrink.',
      'Select High Compression (guaranteed under 50 KB for images), Recommended, or Light.',
      'Download your optimized PDF or compressed image immediately with crisp readability.'
    ],
  },
  'delete-pages': {
    name: 'Delete Pages',
    h1: 'Delete PDF Pages Online Free - Remove Unwanted Pages',
    title: 'Delete PDF Pages Online Free - Remove Pages from PDF | EditEverything',
    description: 'Visually select and delete unwanted pages from any PDF document. Free, easy, and secure with no file size limits or registration required.',
    canonical: `${BASE_URL}/delete-pages`,
    howTo: [
      'Upload your multi-page PDF document to view visual page thumbnails.',
      'Click on the trash icon or select individual pages you want to remove.',
      'Click "Save & Download" to get your trimmed, clean PDF file.'
    ],
  },
  'crop': {
    name: 'Crop PDF',
    h1: 'Crop PDF Margins Online Free - Custom PDF Cropper',
    title: 'Crop PDF Online Free - Trim PDF Margins & Pages | EditEverything',
    description: 'Crop PDF margins and select custom page dimensions. Apply cropping to single pages or entire documents with real-time visual preview.',
    canonical: `${BASE_URL}/crop`,
    howTo: [
      'Upload your PDF and use the visual crop box to trim margins.',
      'Choose whether to apply the crop boundary to current page or all pages.',
      'Click "Apply Crop" to save and download your cropped document.'
    ],
  },
  'rotate': {
    name: 'Rotate PDF',
    h1: 'Rotate PDF Pages Online Free - Permanent Rotation',
    title: 'Rotate PDF Online Free - Rotate PDF Pages Permanently | EditEverything',
    description: 'Rotate PDF pages 90, 180, or 270 degrees clockwise or counterclockwise. Save and download permanently rotated PDF files instantly.',
    canonical: `${BASE_URL}/rotate`,
    howTo: [
      'Upload your document and view thumbnails of all pages.',
      'Click rotate buttons to turn individual pages or all pages 90°, 180°, or 270°.',
      'Click "Save" to export a permanently rotated PDF document.'
    ],
  },
  'watermark': {
    name: 'Watermark PDF',
    h1: 'Add Watermark to PDF Online Free - Text & Image Stamp',
    title: 'Watermark PDF Online Free - Add Text & Image Watermarks | EditEverything',
    description: 'Protect your PDF files with custom text or image watermarks. Adjust transparency, position, rotation, and font with live preview.',
    canonical: `${BASE_URL}/watermark`,
    howTo: [
      'Upload the PDF file you wish to protect or brand.',
      'Enter custom text (e.g., CONFIDENTIAL, DRAFT) or upload a logo image.',
      'Adjust font, transparency, angle, and position, then export your watermarked PDF.'
    ],
  },
  'page-numbers': {
    name: 'Page Numbers',
    h1: 'Add Page Numbers to PDF Online Free',
    title: 'Add Page Numbers to PDF Online Free | EditEverything',
    description: 'Number PDF pages with customizable position, font size, and numbering styles like Page X of Y. Instant and completely private.',
    canonical: `${BASE_URL}/page-numbers`,
    howTo: [
      'Upload your PDF document.',
      'Choose page number location (top, bottom, left, center, right) and format.',
      'Click "Apply Page Numbers" and download your numbered PDF.'
    ],
  },
  'header-footer': {
    name: 'Header & Footer',
    h1: 'Add Header & Footer to PDF Online Free',
    title: 'Add Header & Footer to PDF Online Free | EditEverything',
    description: 'Insert document titles, page numbers, timestamps, and custom text to top and bottom margins of PDF documents.',
    canonical: `${BASE_URL}/header-footer`,
    howTo: [
      'Upload your PDF document.',
      'Type your desired header text (top) and footer text (bottom).',
      'Adjust margins, font style, and alignment, then save your updated file.'
    ],
  },
  'bates-numbering': {
    name: 'Bates Numbering',
    h1: 'Bates Numbering PDF Online Free - Legal Bates Stamping',
    title: 'Bates Numbering PDF Online Free - Legal Bates Stamping | EditEverything',
    description: 'Apply sequential Bates numbering and legal indexing to PDF documents. Customize prefixes, suffixes, digit length, and placement.',
    canonical: `${BASE_URL}/bates-numbering`,
    howTo: [
      'Upload legal documents or exhibits requiring sequential indexing.',
      'Set custom prefix, start number, digit padding (e.g. 000001), and placement.',
      'Click "Apply Bates Numbers" to stamp all pages with legal indices.'
    ],
  },
  'protect': {
    name: 'Password Protect PDF',
    h1: 'Password Protect PDF Online Free - Encrypt PDF',
    title: 'Password Protect PDF Online - Encrypt PDF Free | EditEverything',
    description: 'Secure your PDF files with strong password encryption and permission restrictions. Prevent unauthorized viewing, copying, or printing.',
    canonical: `${BASE_URL}/protect`,
    howTo: [
      'Upload the PDF file you wish to lock and protect.',
      'Enter a strong password to encrypt the file contents.',
      'Download your password-protected PDF file securely.'
    ],
  },
  'unlock': {
    name: 'Unlock PDF',
    h1: 'Unlock Password Protected PDF Online Free',
    title: 'Unlock PDF Online - Remove PDF Password & Restrictions | EditEverything',
    description: 'Remove password security and editing restrictions from your PDF files instantly in your browser.',
    canonical: `${BASE_URL}/unlock`,
    howTo: [
      'Upload your password-protected PDF document.',
      'Enter the document password once to verify authorization.',
      'Download the fully unlocked PDF without restrictions.'
    ],
  },
  'flatten': {
    name: 'Flatten PDF',
    h1: 'Flatten PDF Online Free - Lock Forms & Annotations',
    title: 'Flatten PDF Online Free - Lock Form Fields & Annotations | EditEverything',
    description: 'Flatten interactive PDF forms, signatures, and annotations into non-editable static document layers to prevent tampering.',
    canonical: `${BASE_URL}/flatten`,
    howTo: [
      'Upload a PDF with fillable form fields, comments, or digital signatures.',
      'Click "Flatten PDF" to permanently burn interactive elements into page visuals.',
      'Download the secure, tamper-proof flattened document.'
    ],
  },
  'grayscale': {
    name: 'Grayscale PDF',
    h1: 'Grayscale PDF Online Free - Convert Color PDF to B&W',
    title: 'Grayscale PDF Online Free - Convert Color PDF to B&W | EditEverything',
    description: 'Convert color PDF documents to clean black and white or grayscale. Save printer toner and reduce file size effortlessly.',
    canonical: `${BASE_URL}/grayscale`,
    howTo: [
      'Upload your full-color PDF file.',
      'Choose grayscale conversion mode for ink saving and clean monochrome output.',
      'Download your black & white PDF ready for high-speed printing.'
    ],
  },
  'resize': {
    name: 'Resize PDF Page Dimensions',
    h1: 'Resize PDF Page Dimensions Online - A4, Letter, Legal',
    title: 'Resize PDF Page Dimensions Online - A4, Letter, Legal | EditEverything',
    description: 'Change PDF page size and aspect ratio to standard formats like A4, US Letter, Legal, or custom dimensions.',
    canonical: `${BASE_URL}/resize`,
    howTo: [
      'Upload the document you need to standardize.',
      'Select standard target size (A4, US Letter, Legal) or enter custom dimensions.',
      'Click "Resize PDF" and download your re-dimensioned document.'
    ],
  },
  'pdf-to-images': {
    name: 'PDF to JPG / PNG',
    h1: 'Convert PDF to JPG & PNG Online Free',
    title: 'Convert PDF to JPG / PNG Online Free | EditEverything',
    description: 'Convert and extract every page of your PDF into high-quality JPG or PNG images. Download individual pages or all as a ZIP file.',
    canonical: `${BASE_URL}/pdf-to-images`,
    howTo: [
      'Upload your PDF document.',
      'Choose your preferred image format (JPG or PNG) and image quality.',
      'Download individual page images or all pages packed in a convenient ZIP file.'
    ],
  },
  'images-to-pdf': {
    name: 'JPG to PDF',
    h1: 'Convert JPG & PNG Images to PDF Online Free',
    title: 'Convert JPG & PNG Images to PDF Online Free | EditEverything',
    description: 'Turn multiple JPG, PNG, or WebP images into a single combined PDF document. Reorder photos and adjust orientation easily.',
    canonical: `${BASE_URL}/images-to-pdf`,
    howTo: [
      'Select or drag-and-drop one or more JPG, PNG, or WebP photos.',
      'Reorder image cards and set page orientation (portrait/landscape).',
      'Click "Convert to PDF" to generate a polished multi-page document.'
    ],
  },
  'pdf-to-text': {
    name: 'PDF to Text',
    h1: 'Convert PDF to Text Online Free - Extract Document Text',
    title: 'Convert PDF to Text Online Free - Extract Text from PDF | EditEverything',
    description: 'Extract editable text from PDF documents quickly and accurately. Download as TXT or copy directly to clipboard.',
    canonical: `${BASE_URL}/pdf-to-text`,
    howTo: [
      'Upload your PDF document containing readable text or scans.',
      'The tool instantly extracts all text characters and paragraphs.',
      'Copy extracted text to clipboard or download as a clean .txt file.'
    ],
  },
  'ocr': {
    name: 'OCR Searchable PDF',
    h1: 'OCR Searchable PDF Online Free - Make Scanned PDF Searchable',
    title: 'OCR Searchable PDF Online Free - Make Scanned PDF Searchable | EditEverything',
    description: 'Recognize text in scanned documents and images using browser-based AI OCR. Make non-selectable PDFs searchable and copyable.',
    canonical: `${BASE_URL}/ocr`,
    howTo: [
      'Upload a scanned PDF or photo of a physical document.',
      'AI OCR scans each page to recognize letters, words, and sentences.',
      'Download your searchable PDF with an invisible selectable text layer.'
    ],
  },
  'metadata': {
    name: 'Edit PDF Metadata',
    h1: 'Edit PDF Metadata Online Free - Change Title, Author, Keywords',
    title: 'Edit PDF Metadata Online Free - Change Title, Author, Keywords | EditEverything',
    description: 'View and edit PDF metadata properties including Title, Author, Subject, Keywords, Creator, and Producer tags.',
    canonical: `${BASE_URL}/metadata`,
    howTo: [
      'Upload your PDF document to inspect its internal metadata properties.',
      'Edit or wipe Title, Author, Subject, Keywords, and Creator fields.',
      'Save and download your updated PDF with clean metadata.'
    ],
  },
  'whiteout': {
    name: 'Whiteout & Redact',
    h1: 'Whiteout & Redact PDF Online Free - Erase Sensitive Info',
    title: 'Whiteout & Redact PDF Online Free - Erase Sensitive Info | EditEverything',
    description: 'Permanently blackout or whiteout sensitive information, personal data, and confidential text in PDF documents with zero traces.',
    canonical: `${BASE_URL}/whiteout`,
    howTo: [
      'Upload the document containing private data or sensitive figures.',
      'Draw whiteout or blackout redaction rectangles over confidential regions.',
      'Export the permanently redacted PDF with underlying information erased.'
    ],
  },
  'fill-sign': {
    name: 'Fill & Sign PDF & Images',
    h1: 'Fill & Sign PDF & Images Online Free - Electronic Signature',
    title: 'Fill & Sign PDF & Images Online Free - Electronic Signature | EditEverything',
    description: 'Fill out PDF forms or sign JPG/PNG images electronically. Type, draw, or upload your signature, pick dates, and place cleanly in your browser.',
    canonical: `${BASE_URL}/fill-sign`,
    howTo: [
      'Upload your PDF form, contract, or JPG/PNG image document.',
      'Fill out text fields, pick custom dates, and add checkmarks anywhere on the page.',
      'Draw, type, or upload your signature, drag it to the exact spot, and download.'
    ],
  },
  'exam-photo-resizer': {
    name: 'Passport & Exam Photo Prep',
    h1: 'Passport, Exam Photo & Signature Resizer Under 20KB / 50KB',
    title: 'Passport & Exam Photo / Signature Resizer Under 20KB & 50KB | EditEverything',
    description: 'Resize passport & exam photos or signatures to exact dimensions and KB limits (under 20KB/50KB), whiten signature paper shadows, strip EXIF metadata, and print 4x6 sheets locally.',
    canonical: `${BASE_URL}/exam-photo-resizer`,
    howTo: [
      'Choose a preset (Exam Photo 20-50 KB, Passport 35x45mm, Signature 10-20 KB, or Transparent PNG).',
      'Upload your portrait photo or handwritten signature, adjust framing or paper whiteness threshold.',
      'Download your exact-KB, EXIF-free JPG/PNG or a printable 4x6 photo sheet.'
    ],
  },
};

function buildToolJsonLd(toolId, meta) {
  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        name: `${meta.name} - EditEverything`,
        url: meta.canonical,
        description: meta.description,
        applicationCategory: 'BusinessApplication, UtilitiesApplication',
        operatingSystem: 'All',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        isPartOf: {
          '@type': 'WebSite',
          name: 'EditEverything',
          url: `${BASE_URL}/`,
        },
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          {
            '@type': 'ListItem',
            position: 1,
            name: 'EditEverything',
            item: `${BASE_URL}/`,
          },
          {
            '@type': 'ListItem',
            position: 2,
            name: meta.name,
            item: meta.canonical,
          },
        ],
      },
      {
        '@type': 'FAQPage',
        mainEntity: [
          {
            '@type': 'Question',
            name: `How do I use ${meta.name} on EditEverything?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: meta.howTo.join(' '),
            },
          },
          {
            '@type': 'Question',
            name: `Is ${meta.name} free and private?`,
            acceptedAnswer: {
              '@type': 'Answer',
              text: `Yes. EditEverything processes your files 100% locally inside your browser using WebAssembly. Nothing is uploaded to external servers, and there are no watermarks or registration required.`,
            },
          },
        ],
      },
    ],
  };

  return `<script type="application/ld+json">\n${JSON.stringify(schema, null, 2)}\n    </script>`;
}

function buildHomepageSemanticHtml() {
  const toolCards = Object.entries(TOOL_SEO_MAP)
    .map(([id, t]) => `
      <a href="/${id}" class="block p-5 bg-white border border-slate-200 rounded-2xl hover:border-cyan-400 transition">
        <h3 class="text-lg font-bold text-slate-800 mb-1.5">${t.name}</h3>
        <p class="text-sm text-slate-600">${t.description}</p>
      </a>`)
    .join('\n');

  return `
    <div class="min-h-screen flex flex-col bg-white text-[#2c3e50]">
      <header class="border-b border-slate-200 bg-white/95 sticky top-0 z-50">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <a href="/" class="flex items-center gap-2 text-xl font-extrabold text-slate-900">
            <span>EditEverything</span>
          </a>
          <nav class="hidden lg:flex items-center gap-4 text-sm font-semibold text-slate-700">
            <a href="/compress">Compress</a>
            <a href="/edit">Edit</a>
            <a href="/fill-sign">Fill &amp; Sign</a>
            <a href="/merge">Merge</a>
            <a href="/invert-pdf">Invert PDF</a>
            <a href="/image-text-editor">Edit Image Text (OCR)</a>
          </nav>
        </div>
      </header>

      <main class="flex-1 w-full max-w-6xl mx-auto px-4 py-12 sm:py-16">
        <section class="text-center mb-14">
          <h1 class="text-4xl sm:text-6xl font-black text-slate-800 tracking-tight mb-5">
            Easy, pleasant and productive PDF &amp; Image editor &amp; tools
          </h1>
          <p class="text-lg text-slate-600 max-w-3xl mx-auto mb-8">
            EditEverything (editeverything.online) is a free, 100% private online PDF and image editor. Edit existing text directly in PDFs and images with AI OCR, invert dark PDFs to clean white, merge, split, compress, and sign files with zero server uploads.
          </p>
          <div class="flex flex-wrap justify-center gap-3">
            <a href="/edit" class="px-6 py-3 rounded-xl bg-cyan-600 text-white font-bold">Open PDF Editor</a>
            <a href="/image-text-editor" class="px-6 py-3 rounded-xl bg-slate-100 text-slate-800 font-bold">Edit Text in Image (OCR)</a>
            <a href="/invert-pdf" class="px-6 py-3 rounded-xl bg-slate-100 text-slate-800 font-bold">Invert Dark PDF</a>
          </div>
        </section>

        <section aria-labelledby="all-tools-directory" class="mb-16">
          <h2 id="all-tools-directory" class="text-2xl sm:text-3xl font-extrabold text-slate-800 mb-6">
            All Free Online PDF &amp; Image Tools
          </h2>
          <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            ${toolCards}
          </div>
        </section>

        <section class="bg-slate-50 border border-slate-200 rounded-2xl p-8">
          <h2 class="text-2xl font-bold text-slate-800 mb-3">100% Private Browser Processing</h2>
          <p class="text-slate-600 text-sm leading-relaxed">
            Every EditEverything tool processes your PDFs and images directly inside your own browser using WebAssembly and HTML5 Canvas. Your documents never leave your device.
          </p>
        </section>
      </main>

      <footer class="border-t border-slate-200 bg-slate-900 text-slate-300 py-8 text-center text-xs">
        <p>© 2026 EditEverything (www.editeverything.online). Free, private online PDF &amp; image editor.</p>
      </footer>
    </div>
  `;
}

function buildSemanticToolHtml(toolId, meta) {
  const allToolLinks = Object.entries(TOOL_SEO_MAP)
    .map(([id, t]) => `<li><a href="/${id}" class="text-cyan-700 hover:text-cyan-900 font-medium text-sm underline">${t.name}</a></li>`)
    .join('\n');

  return `
    <div class="min-h-screen flex flex-col bg-white text-[#2c3e50]">
      <!-- Header -->
      <header class="border-b border-slate-200 bg-white/95 backdrop-blur-sm sticky top-0 z-50">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <a href="/" class="flex items-center gap-2.5 text-xl font-black text-slate-800 tracking-tight" aria-label="EditEverything Home">
            <span class="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-600 to-teal-400 flex items-center justify-center text-white font-black text-base shadow-sm">E</span>
            <span>EditEverything</span>
          </a>
          <nav class="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
            <a href="/edit" class="hover:text-cyan-600 transition">PDF Editor</a>
            <a href="/merge" class="hover:text-cyan-600 transition">Merge PDF</a>
            <a href="/split" class="hover:text-cyan-600 transition">Split PDF</a>
            <a href="/compress" class="hover:text-cyan-600 transition">Compress</a>
            <a href="/image-text-editor" class="hover:text-cyan-600 transition">Image OCR</a>
          </nav>
        </div>
      </header>

      <!-- Main Tool Content -->
      <main class="flex-1 w-full max-w-5xl mx-auto px-4 py-12 sm:py-16">
        <div class="text-center mb-10">
          <h1 class="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight mb-4">
            ${meta.h1}
          </h1>
          <p class="text-base sm:text-xl text-slate-600 max-w-3xl mx-auto leading-relaxed">
            ${meta.description}
          </p>
        </div>

        <!-- Interactive Tool Container Placeholder -->
        <div class="bg-slate-50 border-2 border-dashed border-cyan-300 rounded-2xl p-8 sm:p-14 text-center my-8 shadow-sm">
          <div class="w-14 h-14 bg-cyan-100 rounded-full flex items-center justify-center mx-auto mb-4 text-cyan-600 font-bold text-2xl">
            ↑
          </div>
          <h2 class="text-xl sm:text-2xl font-bold text-slate-800 mb-2">Upload File to Start</h2>
          <p class="text-slate-500 text-sm max-w-md mx-auto mb-6">Drag and drop your file here or click below. 100% private in-browser processing.</p>
          <a href="/${toolId}" class="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-cyan-600 hover:bg-cyan-700 text-white font-bold shadow-md hover:shadow-lg transition">
            Select File to ${meta.name}
          </a>
        </div>

        <!-- How To Use Section -->
        <section class="my-16 border-t border-slate-200 pt-12">
          <h2 class="text-2xl sm:text-3xl font-black text-slate-800 text-center mb-8">
            How to ${meta.name} in 3 Simple Steps
          </h2>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div class="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <div class="w-8 h-8 rounded-full bg-cyan-100 text-cyan-700 font-black flex items-center justify-center mb-4">1</div>
              <h3 class="font-bold text-slate-800 mb-2">Upload Document</h3>
              <p class="text-slate-600 text-sm">${meta.howTo[0]}</p>
            </div>
            <div class="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <div class="w-8 h-8 rounded-full bg-cyan-100 text-cyan-700 font-black flex items-center justify-center mb-4">2</div>
              <h3 class="font-bold text-slate-800 mb-2">Customize &amp; Edit</h3>
              <p class="text-slate-600 text-sm">${meta.howTo[1]}</p>
            </div>
            <div class="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <div class="w-8 h-8 rounded-full bg-cyan-100 text-cyan-700 font-black flex items-center justify-center mb-4">3</div>
              <h3 class="font-bold text-slate-800 mb-2">Instant Download</h3>
              <p class="text-slate-600 text-sm">${meta.howTo[2]}</p>
            </div>
          </div>
        </section>

        <!-- Privacy & FAQ Section -->
        <section class="my-12 bg-slate-50 border border-slate-200 rounded-2xl p-8">
          <h2 class="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2">
            <span>🔒</span> 100% Private Client-Side Processing
          </h2>
          <p class="text-slate-600 text-sm leading-relaxed mb-6">
            EditEverything operates directly inside your web browser using modern WebAssembly and HTML5 technology. Your documents are never uploaded to remote servers, external databases, or third-party cloud queues. All modifications happen locally on your device for absolute confidentiality.
          </p>
          <h3 class="text-lg font-bold text-slate-800 mb-3">Frequently Asked Questions</h3>
          <dl class="space-y-4 text-sm">
            <div>
              <dt class="font-bold text-slate-800">How do I use ${meta.name} online for free?</dt>
              <dd class="text-slate-600 mt-1">${meta.howTo.join(' ')}</dd>
            </div>
            <div>
              <dt class="font-bold text-slate-800">Are my files uploaded to any server?</dt>
              <dd class="text-slate-600 mt-1">No. Every step runs locally in your browser on EditEverything (www.editeverything.online), keeping confidential files private.</dd>
            </div>
          </dl>
        </section>

        <!-- Popular Tools Directory -->
        <section class="my-16 border-t border-slate-200 pt-12">
          <h2 class="text-xl font-bold text-slate-800 mb-6">Explore More PDF &amp; Image Tools</h2>
          <ul class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 list-none p-0">
            ${allToolLinks}
          </ul>
        </section>
      </main>

      <!-- Footer -->
      <footer class="border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500">
        <p>© 2026 EditEverything (www.editeverything.online). Free, private, and secure online document suite.</p>
      </footer>
    </div>
  `;
}

function generateSeoPages() {
  if (!fs.existsSync(indexHtmlPath)) {
    console.error(`[SEO Builder] Error: ${indexHtmlPath} does not exist. Run "vite build" first.`);
    process.exit(1);
  }

  const baseHtml = fs.readFileSync(indexHtmlPath, 'utf-8');

  // 1. Pre-render the root Homepage (dist/index.html) with full semantic H1 & crawlable tool links
  const homeSemanticContent = buildHomepageSemanticHtml();
  const homeHtml = baseHtml.replace(/<div id="root"><\/div>/, `<div id="root">${homeSemanticContent}</div>`);
  fs.writeFileSync(indexHtmlPath, homeHtml, 'utf-8');

  let count = 0;

  for (const [toolId, meta] of Object.entries(TOOL_SEO_MAP)) {
    let toolHtml = baseHtml;

    // 1. Replace Title
    toolHtml = toolHtml.replace(/<title>.*?<\/title>/i, `<title>${meta.title}</title>`);

    // 2. Replace Canonical Tag
    toolHtml = toolHtml.replace(/<link\s+rel=["']canonical["']\s+href=["'][^"']*["']\s*\/?>/i, `<link rel="canonical" href="${meta.canonical}" />`);

    // 3. Replace Meta Description & Keywords
    toolHtml = toolHtml.replace(/<meta\s+name=["']description["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta name="description" content="${meta.description}" />`);
    toolHtml = toolHtml.replace(
      /<meta\s+name=["']keywords["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta name="keywords" content="${meta.name}, ${meta.name} online free, EditEverything ${meta.name}, editeverything.online, free PDF tools, private client-side PDF editor" />`
    );

    // 4. Replace OpenGraph Tags
    toolHtml = toolHtml.replace(/<meta\s+property=["']og:title["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta property="og:title" content="${meta.title}" />`);
    toolHtml = toolHtml.replace(/<meta\s+property=["']og:description["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta property="og:description" content="${meta.description}" />`);
    toolHtml = toolHtml.replace(/<meta\s+property=["']og:url["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta property="og:url" content="${meta.canonical}" />`);

    // 5. Replace Twitter Tags
    toolHtml = toolHtml.replace(/<meta\s+name=["']twitter:title["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta name="twitter:title" content="${meta.title}" />`);
    toolHtml = toolHtml.replace(/<meta\s+name=["']twitter:description["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta name="twitter:description" content="${meta.description}" />`);
    toolHtml = toolHtml.replace(/<meta\s+name=["']twitter:url["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta name="twitter:url" content="${meta.canonical}" />`);

    // 6. Replace Schema JSON-LD cleanly with tool-specific WebApplication + BreadcrumbList + FAQPage
    toolHtml = toolHtml.replace(
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/i,
      buildToolJsonLd(toolId, meta)
    );

    // 7. Embed Rich Pre-Rendered Semantic HTML Content into <div id="root"></div>
    const semanticContent = buildSemanticToolHtml(toolId, meta);
    toolHtml = toolHtml.replace(/<div id="root"><\/div>/, `<div id="root">${semanticContent}</div>`);

    // 8. Write to dist/<toolId>/index.html
    const toolDir = path.join(distDir, toolId);
    if (!fs.existsSync(toolDir)) {
      fs.mkdirSync(toolDir, { recursive: true });
    }
    fs.writeFileSync(path.join(toolDir, 'index.html'), toolHtml, 'utf-8');

    // 9. Write to dist/<toolId>.html for cleanUrls direct serving
    fs.writeFileSync(path.join(distDir, `${toolId}.html`), toolHtml, 'utf-8');

    count++;
  }

  console.log(`[SEO Builder] Successfully pre-rendered Homepage + ${count} static SEO tool pages (both .html and /index.html) in dist/!`);
}

generateSeoPages();
