import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distDir = path.resolve(__dirname, '../dist');
const indexHtmlPath = path.join(distDir, 'index.html');

const BASE_URL = 'https://www.editeverything.online';
const toolGuidesPath = path.resolve(__dirname, '../src/data/toolGuides.json');
const TOOL_GUIDES = JSON.parse(fs.readFileSync(toolGuidesPath, 'utf-8'));

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

const TOOL_SEO_MAP = {
  'edit': {
    name: 'PDF Editor',
    h1: 'EditEverything PDF & Image Editor',
    title: 'Free Online PDF Editor - Edit Text & Sign | EditEverything',
    description: 'Edit existing PDF text directly in your browser. Add signatures, shapes, images, and annotations with 100% client-side privacy and zero uploads.',
    canonical: `${BASE_URL}/edit`,
    detail: 'Modify wording, fix typos, adjust fonts and colors, highlight clauses, whiteout sensitive spans, or drop signatures directly onto existing PDF pages using PDF.js and pdf-lib inside your browser memory. Unlike cloud editors that transmit contracts or tax forms to remote servers, EditEverything exports clean, watermark-free PDFs locally with zero hourly caps.',
    howTo: [
      'Upload your PDF file using the file dropzone or load a sample contract or invoice.',
      'Click directly on existing text to edit it, or use the top toolbar for signatures, shapes, and highlights.',
      'Click Save and Download to immediately export your updated PDF without watermarks.'
    ],
  },
  'invert-pdf': {
    name: 'Invert Dark PDF',
    h1: 'Invert & Clean Dark PDF',
    title: 'Invert Dark PDF to White Background | EditEverything',
    description: 'Convert dark-mode or black PDFs into crisp white pages with sharp black text while keeping photos intact. 100% local in-browser PDF inversion.',
    canonical: `${BASE_URL}/invert-pdf`,
    detail: 'Lecture slides, engineering notes, and dark-mode e-books drain black printer ink and are hard to mark up on paper. Our Smart Color-Aware Inversion converts black and dark gray page backgrounds into clean white paper with sharp black text while preserving full-color photos, charts, and diagrams directly in your browser.',
    howTo: [
      'Upload your dark-mode PDF or black-background slide deck (or click the built-in dark PDF sample).',
      'Preview the color-aware inversion in real time and adjust ink-saving contrast if needed.',
      'Download a crisp, printer-ready white-background PDF or PNG with zero cloud uploads.'
    ],
  },
  'image-text-editor': {
    name: 'Edit Text in Image (OCR)',
    h1: 'Edit Text in Image (OCR)',
    title: 'Edit Text in Image Online with OCR AI | EditEverything',
    description: 'Edit text inside JPG, PNG, and scanned images in-place using local browser OCR. Match backdrop colors, font styles, and export cleanly with zero uploads.',
    canonical: `${BASE_URL}/image-text-editor`,
    detail: 'Fix dates, names, amounts, or typos inside screenshots, receipts, certificates, and scanned infographics without Photoshop or source files. Local Tesseract.js WebAssembly OCR detects word bounding boxes and font sizes while automatic canvas sampling matches background shading seamlessly before downloading as PNG, JPG, or PDF.',
    howTo: [
      'Upload any PNG, JPG, WebP image or test with the built-in certificate or receipt sample.',
      'Allow local browser OCR to map character coordinates, colors, and backdrop alignment.',
      'Click any text phrase to edit in-place and download your updated image or PDF.'
    ],
  },
  'merge': {
    name: 'Merge PDF',
    h1: 'Merge PDF Files',
    title: 'Merge PDF Files Online Free - Combine PDFs | EditEverything',
    description: 'Combine multiple PDF documents into a single organized file in seconds. Reorder pages and merge PDFs locally in your browser with zero uploads.',
    canonical: `${BASE_URL}/merge`,
    detail: 'Bundle invoices, applications, scanned certificates, and multi-chapter reports into one unified PDF directly inside browser memory. Drag and drop file cards into the exact sequence you want before combining—sensitive documents never touch remote servers and exported PDFs carry zero watermarks.',
    howTo: [
      'Select two or more PDF files from your computer or phone.',
      'Drag and drop document cards into your preferred reading order.',
      'Click Merge PDF to combine all pages into a single organized download.'
    ],
  },
  'split': {
    name: 'Split PDF',
    h1: 'Split PDF Document',
    title: 'Split PDF & Extract Pages Free | EditEverything',
    description: 'Separate PDFs by page range or split every page into individual files or a ZIP archive. Fast, visual page extraction processed locally in browser.',
    canonical: `${BASE_URL}/split`,
    detail: 'Break multi-chapter books, monthly statements, or combined scan packs into clean standalone files without uploading financial data. Enter custom page intervals (for example 1-3, 5, 8-12) or explode every page into individual numbered PDFs bundled in one ZIP download.',
    howTo: [
      'Select the PDF document you wish to split or extract chapters from.',
      'Choose custom page ranges or select split-every-page mode.',
      'Click Split PDF to download extracted documents individually or as a ZIP archive.'
    ],
  },
  'compress': {
    name: 'Compress PDF & Images',
    h1: 'Compress PDF & Images',
    title: 'Compress PDF & Images Under 50 KB Free | EditEverything',
    description: 'Shrink PDF file sizes or compress JPG, PNG, and WebP images under 50 KB in your browser. Fast, 100% client-side compression with zero file uploads.',
    canonical: `${BASE_URL}/compress`,
    detail: 'Meet strict government portal, scholarship, job application, and email attachment limits without blurring your files or sending IDs to cloud servers. PDF compression strips redundant streams and optimizes embedded assets, while image High Compression binary-searches quality to land strictly under 50 KB.',
    howTo: [
      'Upload a PDF document or any JPG, PNG, or WebP image file.',
      'Pick High Compression (strictly under 50 KB for images), Recommended, or Light mode.',
      'Inspect original vs compressed size and download your lightweight file immediately.'
    ],
  },
  'delete-pages': {
    name: 'Delete Pages',
    h1: 'Delete PDF Pages',
    title: 'Delete PDF Pages Online Free | EditEverything',
    description: 'Preview page thumbnails and remove unwanted pages from any PDF in seconds. Free, visual page deletion processed 100% locally in your browser.',
    canonical: `${BASE_URL}/delete-pages`,
    detail: 'Clean up blank scan pages, cover sheets, or outdated appendices before sending a proposal or filing paperwork. EditEverything renders page thumbnails directly inside browser RAM so you can visually mark pages to remove and save a clean trimmed PDF locally.',
    howTo: [
      'Upload your multi-page PDF document to inspect crisp page thumbnails.',
      'Select any unwanted or blank pages you want permanently removed.',
      'Click Save and Download to export your clean trimmed PDF.'
    ],
  },
  'crop': {
    name: 'Crop PDF',
    h1: 'Crop PDF',
    title: 'Crop PDF Pages & Margins Online Free | EditEverything',
    description: 'Trim PDF margins or set custom page crop boxes for one page or the entire document with real-time preview—processed 100% privately in browser.',
    canonical: `${BASE_URL}/crop`,
    detail: 'Trim wide printer margins, scanner borders, or unwanted headers from academic papers, shipping labels, and e-books cleanly. Apply custom crop dimensions to a single page or propagate uniformly across the whole document using local pdf-lib CropBox geometry.',
    howTo: [
      'Upload your PDF and adjust the visual crop boundary over the page.',
      'Choose whether to apply the crop box to the active page or all pages.',
      'Download your freshly cropped PDF ready for printing or tablet reading.'
    ],
  },
  'rotate': {
    name: 'Rotate PDF',
    h1: 'Rotate PDF',
    title: 'Rotate PDF Pages Permanently Free | EditEverything',
    description: 'Rotate individual or all PDF pages 90, 180, or 270 degrees clockwise or counterclockwise and save permanently rotated files privately in browser.',
    canonical: `${BASE_URL}/rotate`,
    detail: 'Fix sideways mobile scans, upside-down receipts, or landscape tables embedded inside portrait reports. Rotate individual thumbnails or bulk-rotate an entire PDF by 90, 180, or 270 degrees and write the permanent page orientation into the exported file locally.',
    howTo: [
      'Upload your PDF document to preview all page orientations.',
      'Rotate specific pages or all pages 90, 180, or 270 degrees clockwise or left.',
      'Save and download a permanently rotated PDF document.'
    ],
  },
  'watermark': {
    name: 'Watermark PDF',
    h1: 'Watermark PDF',
    title: 'Watermark PDF Text & Image Free | EditEverything',
    description: 'Stamp custom text or logo watermarks onto PDF pages. Customize opacity, angle, font size, and placement with live preview—100% client-side.',
    canonical: `${BASE_URL}/watermark`,
    detail: 'Protect drafts, client proofs, portfolio handouts, and confidential memos before distribution. Stamp diagonal text overlays like CONFIDENTIAL or DRAFT, or embed PNG/JPG company logos with adjustable opacity, rotation, and scale inside your browser.',
    howTo: [
      'Upload the PDF document you want to protect or brand.',
      'Type custom watermark text or upload a PNG/JPG logo watermark.',
      'Fine-tune opacity, rotation angle, font size, and position, then download.'
    ],
  },
  'page-numbers': {
    name: 'Page Numbers',
    h1: 'Add Page Numbers to PDF',
    title: 'Add Page Numbers to PDF Online Free | EditEverything',
    description: 'Add customizable PDF page numbers in headers or footers using Page X of Y formats, margins, and fonts—processed 100% locally in your browser.',
    canonical: `${BASE_URL}/page-numbers`,
    detail: 'Paginate merged reports, thesis chapters, manuals, and court packets cleanly after combining files. Pick header or footer placement, left/center/right alignment, custom font sizing, and clean numbering patterns such as Page X of Y with zero file uploads.',
    howTo: [
      'Upload your unnumbered or merged PDF document.',
      'Select header or footer position, alignment, start page, and numbering style.',
      'Apply numbering and download your paginated PDF instantaneously.'
    ],
  },
  'header-footer': {
    name: 'Header & Footer',
    h1: 'Add Header & Footer to PDF',
    title: 'Add Header & Footer to PDF Online Free | EditEverything',
    description: 'Insert custom header and footer text, document titles, page numbers, and dates into PDF margins with adjustable alignment and fonts in browser.',
    canonical: `${BASE_URL}/header-footer`,
    detail: 'Standardize multi-section business proposals, policy binders, and client deliverables with consistent top and bottom margin labels. Add confidential notices, revision dates, document titles, and alignment across every page privately inside your web browser.',
    howTo: [
      'Upload your PDF document.',
      'Enter custom header and footer text lines for the top and bottom page margins.',
      'Review margin alignment and download the updated PDF locally.'
    ],
  },
  'bates-numbering': {
    name: 'Bates Numbering',
    h1: 'Bates Numbering PDF',
    title: 'Bates Numbering PDF Online Free | EditEverything',
    description: 'Stamp sequential Bates numbers on legal PDFs and exhibits. Customize prefixes, suffixes, digit padding, starting index, and margin placement locally.',
    canonical: `${BASE_URL}/bates-numbering`,
    detail: 'Prepare litigation exhibits, discovery binders, and compliance productions securely without uploading confidential client files to external servers. Configure case prefixes, zero-padded sequence lengths (e.g., 000001), starting indices, and margin corners in browser memory.',
    howTo: [
      'Upload legal discovery PDFs or exhibit packets privately in your browser.',
      'Set your prefix, starting index, digit padding, and corner placement.',
      'Click Apply Bates Numbers to stamp sequential legal references across every page.'
    ],
  },
  'protect': {
    name: 'Password Protect PDF',
    h1: 'Protect PDF with Password',
    title: 'Password Protect & Encrypt PDF Free | EditEverything',
    description: 'Lock PDF documents with strong password encryption and viewing or printing restrictions. Secure your sensitive files 100% locally in your browser.',
    canonical: `${BASE_URL}/protect`,
    detail: 'Secure bank statements, HR records, and confidential tax packages before emailing or archiving them. Password encryption happens strictly in your own browser memory—neither your file nor your password is ever transmitted over the internet.',
    howTo: [
      'Upload the sensitive PDF document you want to lock.',
      'Enter a strong open/permission password locally in your browser.',
      'Download the encrypted PDF file ready for safe sharing.'
    ],
  },
  'unlock': {
    name: 'Unlock PDF',
    h1: 'Unlock Password Protected PDF',
    title: 'Unlock Password-Protected PDF Free | EditEverything',
    description: 'Remove password security and editing or printing restrictions from authorized PDF files instantly inside your browser with zero server uploads.',
    canonical: `${BASE_URL}/unlock`,
    detail: 'Remove repetitive open passwords from bank e-statements, utility bills, or your own archived PDFs once authorized. Enter the document password locally in your browser to decrypt and save an unrestricted working copy without sending credentials to external servers.',
    howTo: [
      'Upload your password-protected PDF file.',
      'Enter the authorized document password locally to unlock it.',
      'Download the decrypted PDF without repeated password prompts.'
    ],
  },
  'flatten': {
    name: 'Flatten PDF',
    h1: 'Flatten PDF',
    title: 'Flatten PDF Forms & Annotations Free | EditEverything',
    description: 'Lock interactive PDF form fields, digital signatures, and comments into static page layers to prevent tampering. Instant, private browser flattening.',
    canonical: `${BASE_URL}/flatten`,
    detail: 'Prevent recipients from editing filled form fields, moving signatures, or stripping comment annotations after delivery. Choose quick AcroForm field flattening or full page-layer flattening directly inside browser RAM before sending signed contracts or government applications.',
    howTo: [
      'Upload a PDF containing interactive form inputs, comments, or placed signatures.',
      'Choose Form Field flattening or Full Visual flattening mode.',
      'Download the locked, tamper-resistant static PDF document.'
    ],
  },
  'grayscale': {
    name: 'Grayscale PDF',
    h1: 'Grayscale PDF',
    title: 'Grayscale PDF - Convert Color to B&W | EditEverything',
    description: 'Convert full-color PDF documents into crisp black-and-white or grayscale pages to save printer toner and reduce file size locally in your browser.',
    canonical: `${BASE_URL}/grayscale`,
    detail: 'Eliminate expensive color-ink waste before printing manuals, drafts, or study handouts, or optimize bloated full-color scans into clean monochrome pages. Live preview lets you inspect grayscale vs high-contrast monochrome readability before saving.',
    howTo: [
      'Upload your color PDF file into the browser workspace.',
      'Choose standard Grayscale or high-contrast Monochrome mode with live preview.',
      'Download your ink-saving black-and-white PDF locally.'
    ],
  },
  'resize': {
    name: 'Resize PDF Page Dimensions',
    h1: 'Resize PDF Page Dimensions',
    title: 'Resize PDF Pages (A4, Letter, Legal) | EditEverything',
    description: 'Standardize PDF page dimensions and aspect ratios to A4, US Letter, Legal, or custom sizes. Scale documents locally in your browser with zero uploads.',
    canonical: `${BASE_URL}/resize`,
    detail: 'Normalize mixed page dimensions after merging international and US documents before printing or binding. Scale content proportionally onto standard A4, US Letter, Legal, A3, or custom point dimensions directly inside your browser.',
    howTo: [
      'Upload the PDF document whose page sizes vary or need standardizing.',
      'Pick A4, US Letter, Legal, A3, or enter exact custom width and height.',
      'Click Resize PDF to export uniformly sized pages cleanly.'
    ],
  },
  'pdf-to-images': {
    name: 'PDF to JPG / PNG',
    h1: 'Convert PDF to JPG / PNG',
    title: 'Convert PDF to JPG / PNG Online Free | EditEverything',
    description: 'Convert and export every page of your PDF into high-resolution JPG or PNG images. Download individual pages or all pages bundled as a ZIP archive.',
    canonical: `${BASE_URL}/pdf-to-images`,
    detail: 'Turn PDF slides, receipts, and design proofs into crisp 150 DPI Standard or 300 DPI High-Res JPG/PNG images using local PDF.js canvas rendering. Download single pages directly or package every page into a one-click ZIP archive privately.',
    howTo: [
      'Upload your PDF document into the converter.',
      'Select JPG or lossless PNG format along with 150 DPI or 300 DPI quality.',
      'Download individual page images or export all pages together as a ZIP.'
    ],
  },
  'images-to-pdf': {
    name: 'JPG to PDF',
    h1: 'Convert JPG to PDF',
    title: 'Convert JPG & PNG Images to PDF Free | EditEverything',
    description: 'Turn multiple JPG, PNG, or WebP images into a single combined PDF document. Reorder photos and adjust page orientation cleanly in your browser.',
    canonical: `${BASE_URL}/images-to-pdf`,
    detail: 'Bundle smartphone receipts, assignment photos, scanned certificates, and screenshots into one clean multi-page PDF without uploading private pictures. Reorder image cards visually and generate a properly proportioned PDF locally.',
    howTo: [
      'Select one or more JPG, PNG, or WebP images from your device.',
      'Verify page sequence thumbnails and clear or add photos as needed.',
      'Click Create PDF Document to download your combined PDF instantaneously.'
    ],
  },
  'pdf-to-text': {
    name: 'PDF to Text',
    h1: 'Extract Text from PDF',
    title: 'Convert PDF to Text (.TXT) Free | EditEverything',
    description: 'Extract readable text and paragraphs from PDF documents in seconds. Copy extracted content to your clipboard or download a clean .txt file locally.',
    canonical: `${BASE_URL}/pdf-to-text`,
    detail: 'Pull selectable text out of reports, PDFs, and scanned images cleanly with built-in Tesseract.js OCR fallback when a file contains scanned image pages. Copy extracted text in one click or save as a UTF-8 .txt file privately in browser.',
    howTo: [
      'Upload any text-based PDF, scanned PDF, or document image.',
      'EditEverything extracts embedded text automatically or falls back to local OCR.',
      'Copy extracted paragraphs to clipboard or download a clean .txt file.'
    ],
  },
  'ocr': {
    name: 'OCR Searchable PDF',
    h1: 'OCR Searchable PDF',
    title: 'OCR Searchable PDF Online Free | EditEverything',
    description: 'Turn scanned PDFs and photos into searchable, selectable text using local WebAssembly OCR. Copy and search document text privately with zero uploads.',
    canonical: `${BASE_URL}/ocr`,
    detail: 'Convert flat image-only PDFs and document snapshots (JPG, PNG, WebP) into Ctrl+F searchable PDFs. Local Tesseract.js WebAssembly recognizes text across 10 languages and embeds an invisible, rotation-accurate selectable text layer directly over your original page visuals.',
    howTo: [
      'Upload a scanned PDF or photo (JPG, PNG, WebP) and choose the document language.',
      'Monitor live OCR scanning progress as invisible text boxes align over each line.',
      'Download your Ctrl+F searchable PDF or copy the recognized text.'
    ],
  },
  'metadata': {
    name: 'Edit PDF Metadata',
    h1: 'Edit PDF Metadata',
    title: 'Edit PDF Metadata Online Free | EditEverything',
    description: 'View, edit, or wipe hidden PDF metadata properties—Title, Author, Subject, Keywords, Creator, and Producer—100% privately inside your web browser.',
    canonical: `${BASE_URL}/metadata`,
    detail: 'Inspect or sanitize hidden PDF properties before publishing whitepapers, resumes, or sensitive legal filings. Update Title, Author, Subject, Keywords, and Creator tags or wipe identifying metadata locally without installing desktop utilities.',
    howTo: [
      'Upload any PDF document to inspect its embedded metadata fields.',
      'Edit or clear Title, Author, Subject, and Keywords properties.',
      'Save and download your updated PDF with clean metadata.'
    ],
  },
  'whiteout': {
    name: 'Whiteout & Redact',
    h1: 'Whiteout & Redact PDF',
    title: 'Whiteout & Redact PDF Online Free | EditEverything',
    description: 'Cover or blackout confidential text, personal details, and sensitive figures in PDF documents directly in your browser with zero server uploads.',
    canonical: `${BASE_URL}/whiteout`,
    detail: 'Mask confidential numbers, addresses, signatures, or proprietary pricing on PDFs before sharing externally. Search text or drag whiteout/blackout redaction rectangles cleanly across pages inside browser memory—for permanent text-stream removal, combine with Flatten PDF.',
    howTo: [
      'Upload the confidential PDF document you need to sanitize.',
      'Choose Whiteout or Blackout style and drag boxes over sensitive regions.',
      'Apply redactions and download your protected PDF locally.'
    ],
  },
  'fill-sign': {
    name: 'Fill & Sign PDF & Images',
    h1: 'Fill & Sign PDF & Images',
    title: 'Fill & Sign PDF & Images Online Free | EditEverything',
    description: 'Fill PDF forms and sign JPG or PNG images electronically in your browser. Type, draw, or upload your signature, add dates, and export privately.',
    canonical: `${BASE_URL}/fill-sign`,
    detail: 'Sign contracts, onboarding forms, and JPG/PNG screenshots without printing, scanning, or creating accounts. Draw with smooth strokes, pick cursive signature fonts, upload an ink scan with automatic whitespace trimming, pick dates, and drag or resize elements with 1:1 scaling.',
    howTo: [
      'Upload your PDF form, contract, or JPG/PNG image document.',
      'Fill text fields, pick formatted dates, and draw, type, or upload your signature.',
      'Drag and resize items onto the exact position and download your signed PDF or PNG.'
    ],
  },
  'exam-photo-resizer': {
    name: 'Passport & Exam Photo Prep',
    h1: 'Passport, Exam Photo & Signature Prep',
    title: 'Exam & Passport Photo Resizer (20KB/50KB) | EditEverything',
    description: 'Resize passport photos and signatures under 20KB or 50KB, whiten paper shadows, strip EXIF data, and build printable 4x6 sheets locally in browser.',
    canonical: `${BASE_URL}/exam-photo-resizer`,
    detail: 'Built for UPSC, SSC, JEE, NEET, IBPS, and global passport/visa applications. Crop to exact 200x230, 35x45 mm (413x531 px), or 2x2 inch dimensions, compress conservatively under 20 KB or 50 KB limits, clear shadowy gray paper off smartphone signature photos to pure #FFFFFF or transparent PNG, strip hidden EXIF/GPS tags, and export 8-copy printable 4x6 sheets.',
    howTo: [
      'Select an exam or passport preset (or enter custom pixel width, height, and max KB cap).',
      'Upload your portrait or signature photo and adjust framing or white paper cutoff threshold.',
      'Download your exact-KB EXIF-free JPG/PNG or a printable 4x6 sheet (JPG or PDF).'
    ],
  },
  'about': {
    name: 'About EditEverything',
    h1: 'Built for Fast, Private PDF & Image Editing in Your Browser',
    title: 'About EditEverything - 26 Free Client-Side PDF Tools',
    description: 'Learn how EditEverything runs 26 free PDF and image tools locally inside your browser using WebAssembly and HTML5 Canvas with zero file uploads.',
    canonical: `${BASE_URL}/about`,
    keywords: 'about EditEverything, Prakhar Rai, client-side PDF tools, WebAssembly PDF editor, zero-upload PDF suite, editeverything.online',
    detail: 'EditEverything (www.editeverything.online) is an independent suite of 26 free client-side PDF and image tools built by Prakhar Rai in India. Every tool processes files inside your browser tab via PDF.js, pdf-lib, Tesseract.js WebAssembly, and HTML5 Canvas with zero cloud queues and zero watermarks.',
    howTo: [
      'Pick any of the 26 PDF or image tools directly in your browser without registration.',
      'Process sensitive contracts, exam photos, or dark PDFs locally on your own device.',
      'Download clean results immediately or reach raiprakhar0123@gmail.com with feedback.'
    ],
  },
  'privacy-security': {
    name: 'Privacy & Zero-Upload Proof',
    h1: 'Zero-Upload Browser Processing & Transparent Telemetry',
    title: 'Privacy & Zero-Upload Security | EditEverything',
    description: 'Verify how EditEverything processes PDFs and images locally in browser memory with zero file uploads and transparent anonymous GA4 page metrics.',
    canonical: `${BASE_URL}/privacy-security`,
    keywords: 'EditEverything privacy policy, zero upload PDF security, verify client-side PDF processing, offline PDF editor privacy',
    detail: 'Every PDF, photo, signature, and password processed on EditEverything stays strictly inside local browser memory. You can verify zero uploads yourself using Chrome DevTools (Network tab) or Airplane Mode. Production pages load Google Analytics 4 (G-L3L9B115H1) solely for anonymous aggregate page/event counts, never file contents or PII.',
    howTo: [
      'Open DevTools (F12 -> Network) or enable Airplane Mode after any tool loads.',
      'Upload and process a sample PDF or image inside your browser tab.',
      'Confirm zero POST requests containing your file bytes ever leave your computer.'
    ],
  },
};

function buildInfoJsonLd(pageId, meta) {
  const isAbout = pageId === 'about';
  const pageNode = isAbout
    ? {
        '@type': 'AboutPage',
        '@id': `${meta.canonical}#webpage`,
        url: meta.canonical,
        name: meta.title,
        description: meta.description,
        inLanguage: 'en',
        isPartOf: { '@id': `${BASE_URL}/#website` },
        mainEntity: { '@id': `${BASE_URL}/#organization` },
        author: { '@id': `${BASE_URL}/#person` },
      }
    : {
        '@type': 'WebPage',
        '@id': `${meta.canonical}#webpage`,
        url: meta.canonical,
        name: meta.title,
        description: meta.description,
        inLanguage: 'en',
        isPartOf: { '@id': `${BASE_URL}/#website` },
        publisher: { '@id': `${BASE_URL}/#organization` },
      };

  const graph = [
    pageNode,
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
  ];

  if (!isAbout) {
    graph.push({
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'How can I verify that EditEverything never uploads my PDF or image files?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Open DevTools (F12 -> Network tab) or turn on Airplane Mode after a tool finishes loading, then edit or compress a sample file. Zero HTTP POST requests carrying file bytes leave your browser.',
          },
        },
        {
          '@type': 'Question',
          name: 'What analytics or local storage does EditEverything use?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Production pages use Google Analytics 4 (G-L3L9B115H1) only for anonymous aggregate page views and basic counts, plus editeverything_lang in localStorage for your selected language. Document text and files never leave your browser.',
          },
        },
      ],
    });
  }

  return `<script type="application/ld+json">\n${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph }, null, 2)}\n    </script>`;
}

function buildToolJsonLd(toolId, meta, guide) {
  const faqItems = (guide?.faqs && guide.faqs.length > 0)
    ? guide.faqs.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      }))
    : [
        {
          '@type': 'Question',
          name: `How do I use ${meta.name} on EditEverything?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: meta.howTo.join(' '),
          },
        },
      ];

  const schema = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebApplication',
        '@id': `${meta.canonical}#webapp`,
        name: `${meta.name} - EditEverything`,
        url: meta.canonical,
        description: meta.description,
        applicationCategory: ['BusinessApplication', 'UtilitiesApplication'],
        operatingSystem: 'All',
        isAccessibleForFree: true,
        inLanguage: 'en',
        browserRequirements: 'Requires JavaScript. Works in Chrome, Edge, Firefox, Safari.',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'USD',
        },
        publisher: {
          '@id': `${BASE_URL}/#organization`,
        },
        creator: {
          '@id': `${BASE_URL}/#person`,
        },
        isPartOf: {
          '@type': 'WebSite',
          '@id': `${BASE_URL}/#website`,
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
        mainEntity: faqItems,
      },
    ],
  };

  return `<script type="application/ld+json">\n${JSON.stringify(schema, null, 2)}\n    </script>`;
}

const INFO_PAGE_IDS = new Set(['about', 'privacy-security']);

function buildHomepageSemanticHtml() {
  const toolCards = Object.entries(TOOL_SEO_MAP)
    .filter(([id]) => !INFO_PAGE_IDS.has(id))
    .map(([id, t]) => `
      <a href="/${id}" class="block p-5 bg-white border border-slate-200 rounded-2xl hover:border-cyan-400 transition">
        <h3 class="text-lg font-bold text-slate-800 mb-1.5">${escapeHtml(t.name)}</h3>
        <p class="text-sm text-slate-600">${escapeHtml(t.description)}</p>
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
            <a href="/about">About</a>
            <a href="/privacy-security">Privacy</a>
          </nav>
        </div>
      </header>

      <main class="flex-1 w-full max-w-6xl mx-auto px-4 py-12 sm:py-16">
        <section class="text-center mb-14">
          <h1 class="text-4xl sm:text-6xl font-black text-slate-800 tracking-tight mb-5">
            Easy, pleasant and productive PDF &amp; Image editor &amp; tools
          </h1>
          <p class="text-lg text-slate-600 max-w-3xl mx-auto mb-8">
            EditEverything (editeverything.online) is a free, 100% private online PDF and image editor. Edit existing text directly in PDFs and images with AI OCR, invert dark PDFs to clean white, merge, split, compress, convert PDF/JPG, number pages, and sign files with zero server uploads.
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
          <p class="text-slate-600 text-sm leading-relaxed mb-4">
            Every EditEverything tool processes your PDFs and images directly inside your own browser using WebAssembly (PDF.js, pdf-lib, Tesseract.js) and HTML5 Canvas. Your documents never leave your device.
          </p>
          <div class="flex flex-wrap gap-4 text-sm font-semibold">
            <a href="/about" class="text-cyan-700 underline">About EditEverything &amp; Architecture</a>
            <a href="/privacy-security" class="text-cyan-700 underline">Verify Zero-Upload Privacy Yourself</a>
          </div>
        </section>
      </main>

      <footer class="border-t border-slate-200 bg-slate-900 text-slate-300 py-8 text-center text-xs">
        <p class="mb-2">© 2026 EditEverything (www.editeverything.online). Free, private online PDF &amp; image editor.</p>
        <div class="flex justify-center gap-4">
          <a href="/about" class="underline text-cyan-300">About EditEverything</a>
          <a href="/privacy-security" class="underline text-cyan-300">Privacy &amp; Zero-Upload Proof</a>
        </div>
      </footer>
    </div>
  `;
}

function buildSemanticInfoHtml(pageId, meta) {
  const toolLinks = Object.entries(TOOL_SEO_MAP)
    .filter(([id]) => !INFO_PAGE_IDS.has(id))
    .map(([id, t]) => `<li><a href="/${id}" class="text-cyan-700 hover:text-cyan-900 font-medium text-sm underline">${escapeHtml(t.name)}</a></li>`)
    .join('\n');

  const bodyContent = pageId === 'about'
    ? `
        <span class="inline-block text-xs font-bold uppercase tracking-wider text-cyan-700 bg-cyan-50 px-3 py-1 rounded-full mb-3">About EditEverything</span>
        <h1 class="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight mb-4">${escapeHtml(meta.h1)}</h1>
        <p class="text-base sm:text-lg text-slate-600 leading-relaxed mb-6">${escapeHtml(meta.description)}</p>
        <p class="text-sm sm:text-base text-slate-700 leading-relaxed mb-8">
          EditEverything (<strong>www.editeverything.online</strong>) is an independent suite of <strong>26 free client-side PDF and image tools</strong> built by <strong>Prakhar Rai</strong> in India. Instead of uploading bank statements, exam photos, handwritten signatures, or confidential legal agreements to remote cloud queues, every operation runs locally inside your browser tab via WebAssembly and HTML5 Canvas with zero daily caps and zero watermarks.
        </p>

        <section class="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-10">
          <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <h2 class="text-lg font-black text-slate-800">26 Free Tools</h2>
            <p class="text-xs text-slate-600 mt-1">Full access across editing, conversion, organization, OCR, and legal stamping with no login walls or exported watermarks.</p>
          </div>
          <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <h2 class="text-lg font-black text-slate-800">WASM + Canvas Stack</h2>
            <p class="text-xs text-slate-600 mt-1">Powered locally by PDF.js, pdf-lib, Tesseract.js WebAssembly OCR, and HTML5 Canvas 2D inside browser RAM.</p>
          </div>
          <div class="p-4 rounded-2xl bg-slate-50 border border-slate-200">
            <h2 class="text-lg font-black text-slate-800">Zero File Uploads</h2>
            <p class="text-xs text-slate-600 mt-1">Sensitive contracts, signatures, and exam IDs stay on your device—works even in Airplane Mode after loading.</p>
          </div>
        </section>

        <section class="space-y-4 mb-10">
          <h2 class="text-2xl font-bold text-slate-800">What Makes EditEverything Different</h2>
          <ul class="space-y-3 text-sm text-slate-700 leading-relaxed list-disc pl-5">
            <li><strong>In-Place Image Text Editor (<a href="/image-text-editor" class="text-cyan-700 font-semibold underline">/image-text-editor</a>):</strong> Edit text directly inside JPG/PNG screenshots with local Tesseract.js OCR and automatic background matching.</li>
            <li><strong>Dark PDF Inverter (<a href="/invert-pdf" class="text-cyan-700 font-semibold underline">/invert-pdf</a>):</strong> Convert black or dark-mode lecture PDFs into crisp printable white pages while keeping embedded color photos intact.</li>
            <li><strong>Passport &amp; Exam Photo Prep (<a href="/exam-photo-resizer" class="text-cyan-700 font-semibold underline">/exam-photo-resizer</a>):</strong> Hit strict 20 KB or 50 KB portal caps, clean camera paper shadows off signatures, strip EXIF tags, and generate 4×6 print sheets.</li>
            <li><strong>Complete PDF Conversion &amp; Legal Suite:</strong> Switch cleanly between <a href="/pdf-to-images" class="text-cyan-700 font-semibold underline">PDF to JPG / PNG</a>, <a href="/images-to-pdf" class="text-cyan-700 font-semibold underline">JPG to PDF</a>, <a href="/pdf-to-text" class="text-cyan-700 font-semibold underline">PDF to Text</a>, <a href="/page-numbers" class="text-cyan-700 font-semibold underline">Page Numbers</a>, and <a href="/bates-numbering" class="text-cyan-700 font-semibold underline">Bates Numbering</a> without third-party servers.</li>
          </ul>
        </section>

        <section class="p-6 rounded-2xl bg-slate-50 border border-slate-200 mb-10 space-y-3 text-sm text-slate-700">
          <h2 class="text-lg font-bold text-slate-800">Creator, Verification &amp; Contact</h2>
          <p>Built and maintained by <strong>Prakhar Rai</strong>. Questions, bug reports, or tool requests: <a href="mailto:raiprakhar0123@gmail.com" class="text-cyan-700 font-bold underline">raiprakhar0123@gmail.com</a>.</p>
          <div class="flex flex-wrap gap-3 text-xs font-semibold">
            <a href="/privacy-security" class="text-cyan-700 underline">Zero-Upload Privacy Verification Guide</a>
            <span>&bull;</span>
            <a href="https://github.com/iPrakharRai/EditEverything" target="_blank" rel="noopener noreferrer" class="text-cyan-700 underline">GitHub Repository</a>
            <span>&bull;</span>
            <a href="https://www.producthunt.com/@iprakhar_rai" target="_blank" rel="noopener noreferrer" class="text-cyan-700 underline">Product Hunt</a>
            <span>&bull;</span>
            <a href="https://www.saashub.com/editeverything-online-alternatives" target="_blank" rel="noopener noreferrer" class="text-cyan-700 underline">SaaSHub</a>
            <span>&bull;</span>
            <a href="https://www.indiehackers.com/Prakhar_Rai" target="_blank" rel="noopener noreferrer" class="text-cyan-700 underline">Indie Hackers</a>
          </div>
        </section>`
    : `
        <span class="inline-block text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-50 px-3 py-1 rounded-full mb-3">Privacy &amp; Security Architecture</span>
        <h1 class="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight mb-4">${escapeHtml(meta.h1)}</h1>
        <p class="text-base sm:text-lg text-slate-600 leading-relaxed mb-6">${escapeHtml(meta.description)}</p>
        <p class="text-sm sm:text-base text-slate-700 leading-relaxed mb-8">${escapeHtml(meta.detail || '')}</p>

        <section class="p-6 rounded-2xl bg-cyan-50 border border-cyan-200 mb-8 space-y-3">
          <h2 class="text-xl font-bold text-slate-800">How to Verify Zero File Uploads Yourself (30 Seconds)</h2>
          <ol class="list-decimal pl-5 space-y-2 text-sm text-slate-700">
            <li>Open any tool (such as <a href="/edit" class="text-cyan-800 font-bold underline">PDF Editor</a> or <a href="/exam-photo-resizer" class="text-cyan-800 font-bold underline">Exam Photo Prep</a>) and press <strong>F12</strong> &rarr; select the <strong>Network</strong> tab.</li>
            <li>Or switch your computer or phone to <strong>Offline / Airplane Mode</strong> once the page finishes loading.</li>
            <li>Process a sample PDF or image and export—verify that <strong>zero HTTP POST requests containing your file bytes</strong> occur.</li>
          </ol>
        </section>

        <section class="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-10 text-sm">
          <div class="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
            <h2 class="font-bold text-slate-800">What Stays Strictly Local</h2>
            <ul class="text-slate-600 space-y-1 list-disc pl-4">
              <li>All uploaded PDFs, PNG/JPG images, and exported files</li>
              <li>Drawn, typed, or uploaded signatures and form fields</li>
              <li>PDF encryption and decryption passwords</li>
              <li>Tesseract.js WASM OCR text recognition data</li>
            </ul>
          </div>
          <div class="p-5 rounded-2xl border border-slate-200 bg-slate-50 space-y-2">
            <h2 class="font-bold text-slate-800">Honest Analytics &amp; Local Storage Disclosure</h2>
            <ul class="text-slate-600 space-y-1 list-disc pl-4">
              <li><code>editeverything_lang</code> in <code>localStorage</code> saves your UI language.</li>
              <li>Production pages load Google Analytics 4 (<code>G-L3L9B115H1</code>) strictly for anonymous aggregate page views and counts—never file bytes or text.</li>
              <li>No remote document storage buckets or third-party AI upload queues exist.</li>
            </ul>
          </div>
        </section>`;

  return `
    <div class="min-h-screen flex flex-col bg-white text-[#2c3e50]">
      <header class="border-b border-slate-200 bg-white/95 sticky top-0 z-50">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <a href="/" class="text-xl font-black text-slate-800">EditEverything</a>
          <nav class="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
            <a href="/edit">PDF Editor</a>
            <a href="/compress">Compress</a>
            <a href="/merge">Merge</a>
            <a href="/about">About</a>
            <a href="/privacy-security">Privacy &amp; Security</a>
          </nav>
        </div>
      </header>
      <main class="flex-1 w-full max-w-4xl mx-auto px-4 py-12 sm:py-16">
        ${bodyContent}
        <div class="flex flex-wrap gap-3 mb-12">
          <a href="/about" class="px-4 py-2 rounded-lg bg-slate-100 text-slate-800 text-sm font-bold">About EditEverything</a>
          <a href="/privacy-security" class="px-4 py-2 rounded-lg bg-slate-100 text-slate-800 text-sm font-bold">Privacy &amp; Zero-Upload Proof</a>
          <a href="/" class="px-4 py-2 rounded-lg bg-cyan-600 text-white text-sm font-bold">Browse All 26 Tools</a>
        </div>
        <section class="border-t border-slate-200 pt-10">
          <h2 class="text-xl font-bold text-slate-800 mb-4">Explore All 26 Free Client-Side Tools</h2>
          <ul class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 list-none p-0">
            ${toolLinks}
          </ul>
        </section>
      </main>
      <footer class="border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500">
        <p>© 2026 EditEverything (www.editeverything.online) • Built by Prakhar Rai • raiprakhar0123@gmail.com</p>
      </footer>
    </div>
  `;
}

function buildSemanticToolHtml(toolId, meta, guide) {
  const steps = (guide?.howTo && guide.howTo.length === 3) ? guide.howTo : meta.howTo;
  const useCasesHtml = (guide?.useCases && guide.useCases.length > 0)
    ? `
        <section class="my-10 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <h2 class="text-xl font-bold text-slate-800 mb-3">Common Use Cases for ${escapeHtml(meta.name)}</h2>
          <ul class="space-y-2 text-sm text-slate-700 list-disc pl-5">
            ${guide.useCases.map((uc) => `<li>${escapeHtml(uc)}</li>`).join('\n            ')}
          </ul>
        </section>`
    : '';

  const specTableHtml = guide?.specTable
    ? `
        <section class="my-10 bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
          <h2 class="text-xl font-bold text-slate-800 mb-4">${escapeHtml(guide.specTable.title)}</h2>
          <div class="overflow-x-auto rounded-xl border border-slate-200">
            <table class="w-full text-left border-collapse text-sm">
              <thead class="bg-slate-50 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  ${guide.specTable.headers.map((h) => `<th class="px-3.5 py-2.5">${escapeHtml(h)}</th>`).join('')}
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 text-slate-700">
                ${guide.specTable.rows.map((row) => `<tr>${row.map((cell) => `<td class="px-3.5 py-2.5">${escapeHtml(cell)}</td>`).join('')}</tr>`).join('\n                ')}
              </tbody>
            </table>
          </div>
          ${guide.specTable.caption ? `<p class="text-xs text-slate-500 mt-2">${escapeHtml(guide.specTable.caption)}</p>` : ''}
        </section>`
    : '';

  const demoFigureHtml = guide?.demoImage
    ? `
          <figure class="my-6">
            <img src="${escapeHtml(guide.demoImage.src)}" alt="${escapeHtml(guide.demoImage.alt)}" width="${guide.demoImage.width}" height="${guide.demoImage.height}" loading="lazy" class="w-full h-auto rounded-xl border border-slate-200" />
            <figcaption class="text-xs text-slate-500 mt-2 text-center">${escapeHtml(guide.demoImage.caption)}</figcaption>
          </figure>`
    : '';

  const faqsList = (guide?.faqs && guide.faqs.length > 0)
    ? guide.faqs
    : [
        {
          q: `How do I use ${meta.name} online for free?`,
          a: steps.join(' '),
        },
        {
          q: 'Are my files uploaded to any server?',
          a: 'No. Every processing step executes locally inside your browser on EditEverything (www.editeverything.online), keeping files private with zero watermarks.',
        },
      ];

  const relatedLinksHtml = (guide?.related && guide.related.length > 0)
    ? `
        <section class="my-10 bg-slate-50 border border-slate-200 rounded-2xl p-6">
          <h2 class="text-lg font-bold text-slate-800 mb-3">Related Workflows</h2>
          <div class="flex flex-wrap gap-3">
            ${guide.related.map((rel) => `<a href="/${escapeHtml(rel.id)}" class="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-cyan-700 font-semibold text-sm hover:border-cyan-400 underline">${escapeHtml(rel.label)}</a>`).join('\n            ')}
          </div>
        </section>`
    : '';

  const otherToolsLinks = Object.entries(TOOL_SEO_MAP)
    .filter(([id]) => !INFO_PAGE_IDS.has(id) && id !== toolId)
    .map(([id, t]) => `<li><a href="/${id}" class="text-cyan-700 hover:text-cyan-900 font-medium text-sm underline">${escapeHtml(t.name)}</a></li>`)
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
          <nav class="hidden md:flex items-center gap-5 text-sm font-semibold text-slate-600">
            <a href="/edit" class="hover:text-cyan-600 transition">PDF Editor</a>
            <a href="/merge" class="hover:text-cyan-600 transition">Merge PDF</a>
            <a href="/compress" class="hover:text-cyan-600 transition">Compress</a>
            <a href="/image-text-editor" class="hover:text-cyan-600 transition">Image OCR</a>
            <a href="/about" class="hover:text-cyan-600 transition">About</a>
            <a href="/privacy-security" class="hover:text-cyan-600 transition">Privacy</a>
          </nav>
        </div>
      </header>

      <!-- Main Tool Content -->
      <main class="flex-1 w-full max-w-5xl mx-auto px-4 py-12 sm:py-16">
        <div class="text-center mb-10">
          <h1 class="text-3xl sm:text-5xl font-black text-slate-900 tracking-tight mb-4">
            ${escapeHtml(meta.h1)}
          </h1>
          <p class="text-base sm:text-xl text-slate-600 max-w-3xl mx-auto leading-relaxed">
            ${escapeHtml(meta.description)}
          </p>
        </div>

        <!-- Interactive Tool Workspace Summary -->
        <div class="bg-slate-50 border-2 border-dashed border-cyan-300 rounded-2xl p-8 sm:p-12 text-center my-8 shadow-sm">
          <h2 class="text-xl sm:text-2xl font-bold text-slate-800 mb-2">Launch ${escapeHtml(meta.name)} in Your Browser</h2>
          <p class="text-slate-600 text-sm max-w-2xl mx-auto">${escapeHtml(guide?.summary || meta.description)}</p>
        </div>

        <!-- How To Use Section -->
        <section class="my-12 border-t border-slate-200 pt-10">
          <h2 class="text-2xl sm:text-3xl font-black text-slate-800 text-center mb-8">
            How to Use ${escapeHtml(meta.name)}
          </h2>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div class="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <div class="w-8 h-8 rounded-full bg-cyan-100 text-cyan-700 font-black flex items-center justify-center mb-4">1</div>
              <h3 class="font-bold text-slate-800 mb-2">Step 1</h3>
              <p class="text-slate-600 text-sm">${escapeHtml(steps[0])}</p>
            </div>
            <div class="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <div class="w-8 h-8 rounded-full bg-cyan-100 text-cyan-700 font-black flex items-center justify-center mb-4">2</div>
              <h3 class="font-bold text-slate-800 mb-2">Step 2</h3>
              <p class="text-slate-600 text-sm">${escapeHtml(steps[1])}</p>
            </div>
            <div class="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
              <div class="w-8 h-8 rounded-full bg-cyan-100 text-cyan-700 font-black flex items-center justify-center mb-4">3</div>
              <h3 class="font-bold text-slate-800 mb-2">Step 3</h3>
              <p class="text-slate-600 text-sm">${escapeHtml(steps[2])}</p>
            </div>
          </div>
        </section>

        ${useCasesHtml}
        ${specTableHtml}

        <!-- Technical Overview & FAQ Section -->
        <section class="my-10 bg-slate-50 border border-slate-200 rounded-2xl p-6 sm:p-8">
          <h2 class="text-xl font-bold text-slate-800 mb-3">
            Technical Overview: ${escapeHtml(meta.name)}
          </h2>
          <p class="text-slate-700 text-sm leading-relaxed mb-4">
            ${escapeHtml(meta.detail || '')}
          </p>
          ${demoFigureHtml}
          <p class="text-slate-600 text-sm leading-relaxed mb-6">
            Processed locally via WebAssembly and HTML5 Canvas (<a href="/privacy-security" class="text-cyan-700 font-semibold underline">Zero-Upload Privacy Proof</a> &bull; <a href="/about" class="text-cyan-700 font-semibold underline">About EditEverything</a>).
          </p>
          <h3 class="text-lg font-bold text-slate-800 mb-3">Frequently Asked Questions</h3>
          <dl class="space-y-4 text-sm">
            ${faqsList.map((faq) => `<div>
              <dt class="font-bold text-slate-800">${escapeHtml(faq.q)}</dt>
              <dd class="text-slate-600 mt-1">${escapeHtml(faq.a)}</dd>
            </div>`).join('\n            ')}
          </dl>
        </section>

        ${relatedLinksHtml}

        <!-- Other Tools Directory -->
        <section class="my-12 border-t border-slate-200 pt-10">
          <h2 class="text-xl font-bold text-slate-800 mb-4">Explore More PDF &amp; Image Tools</h2>
          <ul class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 list-none p-0">
            ${otherToolsLinks}
          </ul>
        </section>
      </main>

      <!-- Footer -->
      <footer class="border-t border-slate-200 bg-white py-8 text-center text-xs text-slate-500">
        <p class="mb-2">© 2026 EditEverything (www.editeverything.online). Free, private, and secure online document suite.</p>
        <div class="flex justify-center gap-4">
          <a href="/about" class="underline text-cyan-700">About EditEverything</a>
          <a href="/privacy-security" class="underline text-cyan-700">Privacy &amp; Zero-Upload Proof</a>
        </div>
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
    const isInfoPage = INFO_PAGE_IDS.has(toolId);
    const guide = isInfoPage ? null : (TOOL_GUIDES[toolId] || null);
    let toolHtml = baseHtml;

    // 1. Replace Title
    toolHtml = toolHtml.replace(/<title>.*?<\/title>/i, `<title>${escapeHtml(meta.title)}</title>`);

    // 2. Replace Canonical Tag
    toolHtml = toolHtml.replace(/<link\s+rel=["']canonical["']\s+href=["'][^"']*["']\s*\/?>/i, `<link rel="canonical" href="${meta.canonical}" />`);

    // 3. Replace Meta Description & Keywords
    const keywordsContent = meta.keywords
      || `${meta.name}, ${meta.name} online free, EditEverything ${meta.name}, editeverything.online, free PDF tools, private client-side PDF editor`;
    toolHtml = toolHtml.replace(/<meta\s+name=["']description["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta name="description" content="${escapeHtml(meta.description)}" />`);
    toolHtml = toolHtml.replace(
      /<meta\s+name=["']keywords["']\s+content=["'][^"']*["']\s*\/?>/i,
      `<meta name="keywords" content="${escapeHtml(keywordsContent)}" />`
    );

    // 4. Replace OpenGraph Tags
    toolHtml = toolHtml.replace(/<meta\s+property=["']og:title["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta property="og:title" content="${escapeHtml(meta.title)}" />`);
    toolHtml = toolHtml.replace(/<meta\s+property=["']og:description["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta property="og:description" content="${escapeHtml(meta.description)}" />`);
    toolHtml = toolHtml.replace(/<meta\s+property=["']og:url["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta property="og:url" content="${meta.canonical}" />`);

    // 5. Replace Twitter Tags
    toolHtml = toolHtml.replace(/<meta\s+name=["']twitter:title["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta name="twitter:title" content="${escapeHtml(meta.title)}" />`);
    toolHtml = toolHtml.replace(/<meta\s+name=["']twitter:description["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta name="twitter:description" content="${escapeHtml(meta.description)}" />`);
    toolHtml = toolHtml.replace(/<meta\s+name=["']twitter:url["']\s+content=["'][^"']*["']\s*\/?>/i, `<meta name="twitter:url" content="${meta.canonical}" />`);

    // 6. Replace Schema JSON-LD cleanly with page-appropriate structured data
    const jsonLd = isInfoPage
      ? buildInfoJsonLd(toolId, meta)
      : buildToolJsonLd(toolId, meta, guide);
    toolHtml = toolHtml.replace(
      /<script type="application\/ld\+json">[\s\S]*?<\/script>/i,
      jsonLd
    );

    // 7. Embed Rich Pre-Rendered Semantic HTML Content into <div id="root"></div>
    const semanticContent = isInfoPage
      ? buildSemanticInfoHtml(toolId, meta)
      : buildSemanticToolHtml(toolId, meta, guide);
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
