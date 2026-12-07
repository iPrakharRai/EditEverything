export interface SeoMeta {
  title: string;
  description: string;
  canonical: string;
  keywords?: string;
}

export const BASE_URL = 'https://www.editeverything.online';

export const DEFAULT_SEO: SeoMeta = {
  title: 'EditEverything - Free Private PDF & Image Editor',
  description: 'Edit PDFs and images 100% locally in your browser. Edit text with AI OCR, invert dark PDFs to white, merge, split, compress, and sign with zero uploads.',
  canonical: `${BASE_URL}/`,
  keywords: 'PDF editor, edit PDF, free PDF tools, invert PDF, dark mode PDF to white, image text editor, OCR editor, merge PDF, split PDF, compress PDF, fill and sign PDF',
};

export const TOOL_SEO_MAP: Record<string, SeoMeta> = {
  'edit': {
    title: 'Free Online PDF Editor - Edit Text & Sign | EditEverything',
    description: 'Edit existing PDF text directly in your browser. Add signatures, shapes, images, and annotations with 100% client-side privacy and zero uploads.',
    canonical: `${BASE_URL}/edit`,
    keywords: 'edit PDF text, free PDF editor, online PDF editor, modify PDF, edit existing text in PDF, client-side PDF editor',
  },
  'invert-pdf': {
    title: 'Invert Dark PDF to White Background | EditEverything',
    description: 'Convert dark-mode or black PDFs into crisp white pages with sharp black text while keeping photos intact. 100% local in-browser PDF inversion.',
    canonical: `${BASE_URL}/invert-pdf`,
    keywords: 'invert dark PDF, dark mode PDF to white, convert dark PDF to light, clean black PDF background, invert PDF colors for printing',
  },
  'image-text-editor': {
    title: 'Edit Text in Image Online with OCR AI | EditEverything',
    description: 'Edit text inside JPG, PNG, and scanned images in-place using local browser OCR. Match backdrop colors, font styles, and export cleanly with zero uploads.',
    canonical: `${BASE_URL}/image-text-editor`,
    keywords: 'edit text in image, image text editor, OCR text editor, change text in picture, replace text in photo, AI OCR editor',
  },
  'merge': {
    title: 'Merge PDF Files Online Free - Combine PDFs | EditEverything',
    description: 'Combine multiple PDF documents into a single organized file in seconds. Reorder pages and merge PDFs locally in your browser with zero uploads.',
    canonical: `${BASE_URL}/merge`,
    keywords: 'merge PDF, combine PDF files, join PDFs online, free PDF merger, combine documents into one PDF',
  },
  'split': {
    title: 'Split PDF & Extract Pages Free | EditEverything',
    description: 'Separate PDFs by page range or split every page into individual files or a ZIP archive. Fast, visual page extraction processed locally in browser.',
    canonical: `${BASE_URL}/split`,
    keywords: 'split PDF, extract PDF pages, separate PDF pages, split PDF into multiple files, free PDF splitter',
  },
  'compress': {
    title: 'Compress PDF & Images Under 50 KB Free | EditEverything',
    description: 'Shrink PDF file sizes or compress JPG, PNG, and WebP images under 50 KB in your browser. Fast, 100% client-side compression with zero file uploads.',
    canonical: `${BASE_URL}/compress`,
    keywords: 'compress PDF, compress image under 50kb, reduce image size in kb, shrink JPG PNG, free PDF compressor, optimize PDF for email',
  },
  'delete-pages': {
    title: 'Delete PDF Pages Online Free | EditEverything',
    description: 'Preview page thumbnails and remove unwanted pages from any PDF in seconds. Free, visual page deletion processed 100% locally in your browser.',
    canonical: `${BASE_URL}/delete-pages`,
    keywords: 'delete pages from PDF, remove PDF pages, delete PDF page online, remove unwanted pages from PDF, free PDF page remover',
  },
  'crop': {
    title: 'Crop PDF Pages & Margins Online Free | EditEverything',
    description: 'Trim PDF margins or set custom page crop boxes for one page or the entire document with real-time preview—processed 100% privately in browser.',
    canonical: `${BASE_URL}/crop`,
    keywords: 'crop PDF, trim PDF margins, crop PDF online free, resize PDF margins, cut PDF pages',
  },
  'rotate': {
    title: 'Rotate PDF Pages Permanently Free | EditEverything',
    description: 'Rotate individual or all PDF pages 90, 180, or 270 degrees clockwise or counterclockwise and save permanently rotated files privately in browser.',
    canonical: `${BASE_URL}/rotate`,
    keywords: 'rotate PDF, rotate PDF pages, turn PDF upside down, rotate PDF permanently, free PDF rotator',
  },
  'watermark': {
    title: 'Watermark PDF Text & Image Free | EditEverything',
    description: 'Stamp custom text or logo watermarks onto PDF pages. Customize opacity, angle, font size, and placement with live preview—100% client-side.',
    canonical: `${BASE_URL}/watermark`,
    keywords: 'watermark PDF, add watermark to PDF, text watermark PDF, stamp PDF, protect PDF with watermark',
  },
  'page-numbers': {
    title: 'Add Page Numbers to PDF Online Free | EditEverything',
    description: 'Add customizable PDF page numbers in headers or footers using Page X of Y formats, margins, and fonts—processed 100% locally in your browser.',
    canonical: `${BASE_URL}/page-numbers`,
    keywords: 'add page numbers to PDF, paginate PDF, number PDF pages, insert page numbers, PDF page numbering online',
  },
  'header-footer': {
    title: 'Add Header & Footer to PDF Online Free | EditEverything',
    description: 'Insert custom header and footer text, document titles, page numbers, and dates into PDF margins with adjustable alignment and fonts in browser.',
    canonical: `${BASE_URL}/header-footer`,
    keywords: 'add header to PDF, add footer to PDF, custom PDF header, PDF footer text, header and footer generator',
  },
  'bates-numbering': {
    title: 'Bates Numbering PDF Online Free | EditEverything',
    description: 'Stamp sequential Bates numbers on legal PDFs and exhibits. Customize prefixes, suffixes, digit padding, starting index, and margin placement locally.',
    canonical: `${BASE_URL}/bates-numbering`,
    keywords: 'bates numbering PDF, legal bates stamping, sequential numbering PDF, bates stamp online free, legal document numbering',
  },
  'protect': {
    title: 'Password Protect & Encrypt PDF Free | EditEverything',
    description: 'Lock PDF documents with strong password encryption and viewing or printing restrictions. Secure your sensitive files 100% locally in your browser.',
    canonical: `${BASE_URL}/protect`,
    keywords: 'password protect PDF, encrypt PDF, lock PDF with password, set PDF password, secure PDF file',
  },
  'unlock': {
    title: 'Unlock Password-Protected PDF Free | EditEverything',
    description: 'Remove password security and editing or printing restrictions from authorized PDF files instantly inside your browser with zero server uploads.',
    canonical: `${BASE_URL}/unlock`,
    keywords: 'unlock PDF, remove PDF password, decrypt PDF, remove PDF security restrictions, unlock protected PDF',
  },
  'flatten': {
    title: 'Flatten PDF Forms & Annotations Free | EditEverything',
    description: 'Lock interactive PDF form fields, digital signatures, and comments into static page layers to prevent tampering. Instant, private browser flattening.',
    canonical: `${BASE_URL}/flatten`,
    keywords: 'flatten PDF, lock PDF form fields, make PDF non editable, flatten annotations, secure PDF forms',
  },
  'grayscale': {
    title: 'Grayscale PDF - Convert Color to B&W | EditEverything',
    description: 'Convert full-color PDF documents into crisp black-and-white or grayscale pages to save printer toner and reduce file size locally in your browser.',
    canonical: `${BASE_URL}/grayscale`,
    keywords: 'grayscale PDF, convert PDF to black and white, monochrome PDF, save printer ink PDF, black and white PDF converter',
  },
  'resize': {
    title: 'Resize PDF Pages (A4, Letter, Legal) | EditEverything',
    description: 'Standardize PDF page dimensions and aspect ratios to A4, US Letter, Legal, or custom sizes. Scale documents locally in your browser with zero uploads.',
    canonical: `${BASE_URL}/resize`,
    keywords: 'resize PDF pages, change PDF size to A4, convert Letter to A4, resize page dimensions, scale PDF pages',
  },
  'pdf-to-images': {
    title: 'Convert PDF to JPG / PNG Online Free | EditEverything',
    description: 'Convert and export every page of your PDF into high-resolution JPG or PNG images. Download individual pages or all pages bundled as a ZIP archive.',
    canonical: `${BASE_URL}/pdf-to-images`,
    keywords: 'PDF to JPG, PDF to PNG, convert PDF to image, export PDF pages as photos, high resolution PDF to image',
  },
  'images-to-pdf': {
    title: 'Convert JPG & PNG Images to PDF Free | EditEverything',
    description: 'Turn multiple JPG, PNG, or WebP images into a single combined PDF document. Reorder photos and adjust page orientation cleanly in your browser.',
    canonical: `${BASE_URL}/images-to-pdf`,
    keywords: 'JPG to PDF, PNG to PDF, images to PDF, convert pictures to PDF, photos to single PDF',
  },
  'pdf-to-text': {
    title: 'Convert PDF to Text (.TXT) Free | EditEverything',
    description: 'Extract readable text and paragraphs from PDF documents in seconds. Copy extracted content to your clipboard or download a clean .txt file locally.',
    canonical: `${BASE_URL}/pdf-to-text`,
    keywords: 'PDF to text, extract text from PDF, copy text from PDF, convert PDF to TXT, online PDF text extractor',
  },
  'ocr': {
    title: 'OCR Searchable PDF Online Free | EditEverything',
    description: 'Turn scanned PDFs and photos into searchable, selectable text using local WebAssembly OCR. Copy and search document text privately with zero uploads.',
    canonical: `${BASE_URL}/ocr`,
    keywords: 'OCR PDF, searchable PDF, make scanned PDF searchable, extract text from scanned PDF, free OCR tool',
  },
  'metadata': {
    title: 'Edit PDF Metadata Online Free | EditEverything',
    description: 'View, edit, or wipe hidden PDF metadata properties—Title, Author, Subject, Keywords, Creator, and Producer—100% privately inside your web browser.',
    canonical: `${BASE_URL}/metadata`,
    keywords: 'edit PDF metadata, change PDF title, edit PDF author, modify PDF properties, clean PDF metadata',
  },
  'whiteout': {
    title: 'Whiteout & Redact PDF Online Free | EditEverything',
    description: 'Cover or blackout confidential text, personal details, and sensitive figures in PDF documents directly in your browser with zero server uploads.',
    canonical: `${BASE_URL}/whiteout`,
    keywords: 'whiteout PDF, redact PDF, blackout PDF text, erase text in PDF, hide confidential info in PDF',
  },
  'fill-sign': {
    title: 'Fill & Sign PDF & Images Online Free | EditEverything',
    description: 'Fill PDF forms and sign JPG or PNG images electronically in your browser. Type, draw, or upload your signature, add dates, and export privately.',
    canonical: `${BASE_URL}/fill-sign`,
    keywords: 'fill and sign PDF, sign image online, add signature to photo, sign PDF online free, electronic signature PDF, fill PDF forms online',
  },
  'exam-photo-resizer': {
    title: 'Exam & Passport Photo Resizer (20KB/50KB) | EditEverything',
    description: 'Resize passport photos and signatures under 20KB or 50KB, whiten paper shadows, strip EXIF data, and build printable 4x6 sheets locally in browser.',
    canonical: `${BASE_URL}/exam-photo-resizer`,
    keywords: 'exam photo resizer, resize signature under 20kb, passport photo maker 35x45mm, compress photo under 50kb, clean white signature background, strip exif metadata',
  },
  'about': {
    title: 'About EditEverything - 26 Free Client-Side PDF Tools',
    description: 'Learn how EditEverything runs 26 free PDF and image tools locally inside your browser using WebAssembly and HTML5 Canvas with zero file uploads.',
    canonical: `${BASE_URL}/about`,
    keywords: 'about EditEverything, Prakhar Rai, client-side PDF tools, no upload PDF editor',
  },
  'privacy-security': {
    title: 'Privacy & Zero-Upload Security | EditEverything',
    description: 'Verify how EditEverything processes PDFs and images locally in browser memory with zero file uploads and transparent anonymous GA4 page metrics.',
    canonical: `${BASE_URL}/privacy-security`,
    keywords: 'EditEverything privacy policy, zero upload PDF editor, verify client-side PDF security',
  },
};
