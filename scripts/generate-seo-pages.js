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
    title: 'Free Online PDF Editor - Edit Existing Text & Sign | EditEverything',
    description: 'Edit existing text in PDFs directly in your browser. Add annotations, images, shapes, and signatures with complete privacy on EditEverything.',
    canonical: `${BASE_URL}/edit`,
  },
  'invert-pdf': {
    title: 'Invert Dark PDF to Clean White Background Online | EditEverything',
    description: 'Invert black or dark mode PDFs into clean, crisp white documents with sharp black text. Perfect for printing and ink-saving. 100% client-side.',
    canonical: `${BASE_URL}/invert-pdf`,
  },
  'image-text-editor': {
    title: 'Edit Text in Image Online with OCR AI | EditEverything',
    description: 'Edit text inside JPG, PNG, and scanned images in-place using smart OCR recognition. Matches font style, alignment, and formatting automatically.',
    canonical: `${BASE_URL}/image-text-editor`,
  },
  'merge': {
    title: 'Merge PDF Files Online Free - Combine PDFs | EditEverything',
    description: 'Combine multiple PDF documents into a single organized file in seconds. Reorder, drag-and-drop, and merge PDFs securely with zero uploads.',
    canonical: `${BASE_URL}/merge`,
  },
  'split': {
    title: 'Split PDF Online Free - Extract Pages from PDF | EditEverything',
    description: 'Separate PDF pages or extract custom page ranges into individual documents instantly. Fast, visual, and 100% secure in your browser.',
    canonical: `${BASE_URL}/split`,
  },
  'compress': {
    title: 'Compress PDF Online - Reduce PDF File Size Free | EditEverything',
    description: 'Reduce PDF file size up to 80% without losing quality. Optimize documents for email and web sharing with fast client-side compression.',
    canonical: `${BASE_URL}/compress`,
  },
  'delete-pages': {
    title: 'Delete PDF Pages Online Free - Remove Pages from PDF | EditEverything',
    description: 'Visually select and delete unwanted pages from any PDF document. Free, easy, and secure with no file size limits or registration required.',
    canonical: `${BASE_URL}/delete-pages`,
  },
  'crop': {
    title: 'Crop PDF Online Free - Trim PDF Margins & Pages | EditEverything',
    description: 'Crop PDF margins and select custom page dimensions. Apply cropping to single pages or entire documents with real-time visual preview.',
    canonical: `${BASE_URL}/crop`,
  },
  'rotate': {
    title: 'Rotate PDF Online Free - Rotate PDF Pages Permanently | EditEverything',
    description: 'Rotate PDF pages 90, 180, or 270 degrees clockwise or counterclockwise. Save and download permanently rotated PDF files instantly.',
    canonical: `${BASE_URL}/rotate`,
  },
  'watermark': {
    title: 'Watermark PDF Online Free - Add Text & Image Watermarks | EditEverything',
    description: 'Protect your PDF files with custom text or image watermarks. Adjust transparency, position, rotation, and font with live preview.',
    canonical: `${BASE_URL}/watermark`,
  },
  'page-numbers': {
    title: 'Add Page Numbers to PDF Online Free | EditEverything',
    description: 'Number PDF pages with customizable position, font size, and numbering styles like Page X of Y. Instant and completely private.',
    canonical: `${BASE_URL}/page-numbers`,
  },
  'header-footer': {
    title: 'Add Header & Footer to PDF Online Free | EditEverything',
    description: 'Insert document titles, page numbers, timestamps, and custom text to top and bottom margins of PDF documents.',
    canonical: `${BASE_URL}/header-footer`,
  },
  'bates-numbering': {
    title: 'Bates Numbering PDF Online Free - Legal Bates Stamping | EditEverything',
    description: 'Apply sequential Bates numbering and legal indexing to PDF documents. Customize prefixes, suffixes, digit length, and placement.',
    canonical: `${BASE_URL}/bates-numbering`,
  },
  'protect': {
    title: 'Password Protect PDF Online - Encrypt PDF Free | EditEverything',
    description: 'Secure your PDF files with strong password encryption and permission restrictions. Prevent unauthorized viewing, copying, or printing.',
    canonical: `${BASE_URL}/protect`,
  },
  'unlock': {
    title: 'Unlock PDF Online - Remove PDF Password & Restrictions | EditEverything',
    description: 'Remove password security and editing restrictions from your PDF files instantly in your browser.',
    canonical: `${BASE_URL}/unlock`,
  },
  'flatten': {
    title: 'Flatten PDF Online Free - Lock Form Fields & Annotations | EditEverything',
    description: 'Flatten interactive PDF forms, signatures, and annotations into non-editable static document layers to prevent tampering.',
    canonical: `${BASE_URL}/flatten`,
  },
  'grayscale': {
    title: 'Grayscale PDF Online Free - Convert Color PDF to B&W | EditEverything',
    description: 'Convert color PDF documents to clean black and white or grayscale. Save printer toner and reduce file size effortlessly.',
    canonical: `${BASE_URL}/grayscale`,
  },
  'resize': {
    title: 'Resize PDF Page Dimensions Online - A4, Letter, Legal | EditEverything',
    description: 'Change PDF page size and aspect ratio to standard formats like A4, US Letter, Legal, or custom dimensions.',
    canonical: `${BASE_URL}/resize`,
  },
  'pdf-to-images': {
    title: 'Convert PDF to JPG / PNG Online Free | EditEverything',
    description: 'Convert and extract every page of your PDF into high-quality JPG or PNG images. Download individual pages or all as a ZIP file.',
    canonical: `${BASE_URL}/pdf-to-images`,
  },
  'images-to-pdf': {
    title: 'Convert JPG & PNG Images to PDF Online Free | EditEverything',
    description: 'Turn multiple JPG, PNG, or WebP images into a single combined PDF document. Reorder photos and adjust orientation easily.',
    canonical: `${BASE_URL}/images-to-pdf`,
  },
  'pdf-to-text': {
    title: 'Convert PDF to Text Online Free - Extract Text from PDF | EditEverything',
    description: 'Extract editable text from PDF documents quickly and accurately. Download as TXT or copy directly to clipboard.',
    canonical: `${BASE_URL}/pdf-to-text`,
  },
  'ocr': {
    title: 'OCR Searchable PDF Online Free - Make Scanned PDF Searchable | EditEverything',
    description: 'Recognize text in scanned documents and images using browser-based AI OCR. Make non-selectable PDFs searchable and copyable.',
    canonical: `${BASE_URL}/ocr`,
  },
  'metadata': {
    title: 'Edit PDF Metadata Online Free - Change Title, Author, Keywords | EditEverything',
    description: 'View and edit PDF metadata properties including Title, Author, Subject, Keywords, Creator, and Producer tags.',
    canonical: `${BASE_URL}/metadata`,
  },
  'whiteout': {
    title: 'Whiteout & Redact PDF Online Free - Erase Sensitive Info | EditEverything',
    description: 'Permanently blackout or whiteout sensitive information, personal data, and confidential text in PDF documents with zero traces.',
    canonical: `${BASE_URL}/whiteout`,
  },
  'fill-sign': {
    title: 'Fill & Sign PDF Online Free - Electronic Signature | EditEverything',
    description: 'Fill out PDF forms and add legally compliant electronic signatures. Type, draw, or upload your signature directly in your browser.',
    canonical: `${BASE_URL}/fill-sign`,
  },
};

function generateSeoPages() {
  if (!fs.existsSync(indexHtmlPath)) {
    console.error(`[SEO Builder] Error: ${indexHtmlPath} does not exist. Run "vite build" first.`);
    process.exit(1);
  }

  const baseHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
  let count = 0;

  for (const [toolId, meta] of Object.entries(TOOL_SEO_MAP)) {
    let toolHtml = baseHtml;

    // 1. Replace Title
    toolHtml = toolHtml.replace(/<title>.*?<\/title>/i, `<title>${meta.title}</title>`);

    // 2. Replace Canonical Tag
    toolHtml = toolHtml.replace(/<link\s+rel=["']canonical["']\s+href=["'][^"']*["']\s*\/?>/i, `<link rel="canonical" href="${meta.canonical}" />`);

    // 3. Replace Meta Description
    toolHtml = toolHtml.replace(/<meta\s+name=["']description["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta name="description" content="${meta.description}" />`);

    // 4. Replace OpenGraph Tags
    toolHtml = toolHtml.replace(/<meta\s+property=["']og:title["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta property="og:title" content="${meta.title}" />`);
    toolHtml = toolHtml.replace(/<meta\s+property=["']og:description["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta property="og:description" content="${meta.description}" />`);
    toolHtml = toolHtml.replace(/<meta\s+property=["']og:url["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta property="og:url" content="${meta.canonical}" />`);

    // 5. Replace Twitter Tags
    toolHtml = toolHtml.replace(/<meta\s+name=["']twitter:title["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta name="twitter:title" content="${meta.title}" />`);
    toolHtml = toolHtml.replace(/<meta\s+name=["']twitter:description["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta name="twitter:description" content="${meta.description}" />`);
    toolHtml = toolHtml.replace(/<meta\s+name=["']twitter:url["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta name="twitter:url" content="${meta.canonical}" />`);

    // 6. Replace Schema JSON-LD WebApplication url
    toolHtml = toolHtml.replace(/"url":\s*"https:\/\/www\.editeverything\.online\/"/, `"url": "${meta.canonical}"`);

    // Write to dist/<toolId>/index.html
    const toolDir = path.join(distDir, toolId);
    if (!fs.existsSync(toolDir)) {
      fs.mkdirSync(toolDir, { recursive: true });
    }
    fs.writeFileSync(path.join(toolDir, 'index.html'), toolHtml, 'utf-8');
    count++;
  }

  console.log(`[SEO Builder] Successfully generated ${count} pre-rendered static SEO tool pages in dist/!`);
}

generateSeoPages();
