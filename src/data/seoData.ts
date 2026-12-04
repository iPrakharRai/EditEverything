export interface SeoMeta {
  title: string;
  description: string;
  canonical: string;
  keywords?: string;
}

export const BASE_URL = 'https://www.editeverything.online';

export const DEFAULT_SEO: SeoMeta = {
  title: 'EditEverything - Free Online PDF & Image Editor & Tools',
  description: 'EditEverything is a free, 100% private online PDF and image editor. Edit existing text directly in PDFs and images with AI OCR, invert dark PDFs to clean white, merge, split, compress, and sign files with complete privacy.',
  canonical: `${BASE_URL}/`,
  keywords: 'PDF editor, edit PDF, free PDF tools, invert PDF, dark mode PDF to white, clean black background PDF, image text editor, OCR editor, merge PDF, split PDF, compress PDF, fill and sign PDF, edit existing text in PDF',
};

export const TOOL_SEO_MAP: Record<string, SeoMeta> = {
  'edit': {
    title: 'Free Online PDF Editor - Edit Existing Text & Sign | EditEverything',
    description: 'Edit existing text in PDFs directly in your browser. Add annotations, images, shapes, and signatures with complete privacy on EditEverything.',
    canonical: `${BASE_URL}/edit`,
    keywords: 'edit PDF text, free PDF editor, online PDF editor, modify PDF, edit existing text in PDF, client-side PDF editor',
  },
  'invert-pdf': {
    title: 'Invert Dark PDF to Clean White Background Online | EditEverything',
    description: 'Invert black or dark mode PDFs into clean, crisp white documents with sharp black text. Perfect for printing and ink-saving. 100% client-side.',
    canonical: `${BASE_URL}/invert-pdf`,
    keywords: 'invert dark PDF, dark mode PDF to white, convert dark PDF to light, clean black PDF background, invert PDF colors for printing',
  },
  'image-text-editor': {
    title: 'Edit Text in Image Online with OCR AI | EditEverything',
    description: 'Edit text inside JPG, PNG, and scanned images in-place using smart OCR recognition. Matches font style, alignment, and formatting automatically.',
    canonical: `${BASE_URL}/image-text-editor`,
    keywords: 'edit text in image, image text editor, OCR text editor, change text in picture, replace text in photo, AI OCR editor',
  },
  'merge': {
    title: 'Merge PDF Files Online Free - Combine PDFs | EditEverything',
    description: 'Combine multiple PDF documents into a single organized file in seconds. Reorder, drag-and-drop, and merge PDFs securely with zero uploads.',
    canonical: `${BASE_URL}/merge`,
    keywords: 'merge PDF, combine PDF files, join PDFs online, free PDF merger, combine documents into one PDF',
  },
  'split': {
    title: 'Split PDF Online Free - Extract Pages from PDF | EditEverything',
    description: 'Separate PDF pages or extract custom page ranges into individual documents instantly. Fast, visual, and 100% secure in your browser.',
    canonical: `${BASE_URL}/split`,
    keywords: 'split PDF, extract PDF pages, separate PDF pages, split PDF into multiple files, free PDF splitter',
  },
  'compress': {
    title: 'Compress PDF & Images Online - Under 50 KB Free | EditEverything',
    description: 'Reduce PDF file size or compress JPG, PNG, and WebP images under 50 KB with High Compression. 100% private in your browser.',
    canonical: `${BASE_URL}/compress`,
    keywords: 'compress PDF, compress image under 50kb, reduce image size in kb, shrink JPG PNG, free PDF compressor, optimize PDF for email',
  },
  'delete-pages': {
    title: 'Delete PDF Pages Online Free - Remove Pages from PDF | EditEverything',
    description: 'Visually select and delete unwanted pages from any PDF document. Free, easy, and secure with no file size limits or registration required.',
    canonical: `${BASE_URL}/delete-pages`,
    keywords: 'delete pages from PDF, remove PDF pages, delete PDF page online, remove unwanted pages from PDF, free PDF page remover',
  },
  'crop': {
    title: 'Crop PDF Online Free - Trim PDF Margins & Pages | EditEverything',
    description: 'Crop PDF margins and select custom page dimensions. Apply cropping to single pages or entire documents with real-time visual preview.',
    canonical: `${BASE_URL}/crop`,
    keywords: 'crop PDF, trim PDF margins, crop PDF online free, resize PDF margins, cut PDF pages',
  },
  'rotate': {
    title: 'Rotate PDF Online Free - Rotate PDF Pages Permanently | EditEverything',
    description: 'Rotate PDF pages 90, 180, or 270 degrees clockwise or counterclockwise. Save and download permanently rotated PDF files instantly.',
    canonical: `${BASE_URL}/rotate`,
    keywords: 'rotate PDF, rotate PDF pages, turn PDF upside down, rotate PDF permanently, free PDF rotator',
  },
  'watermark': {
    title: 'Watermark PDF Online Free - Add Text & Image Watermarks | EditEverything',
    description: 'Protect your PDF files with custom text or image watermarks. Adjust transparency, position, rotation, and font with live preview.',
    canonical: `${BASE_URL}/watermark`,
    keywords: 'watermark PDF, add watermark to PDF, text watermark PDF, stamp PDF, protect PDF with watermark',
  },
  'page-numbers': {
    title: 'Add Page Numbers to PDF Online Free | EditEverything',
    description: 'Number PDF pages with customizable position, font size, and numbering styles like Page X of Y. Instant and completely private.',
    canonical: `${BASE_URL}/page-numbers`,
    keywords: 'add page numbers to PDF, paginate PDF, number PDF pages, insert page numbers, PDF page numbering online',
  },
  'header-footer': {
    title: 'Add Header & Footer to PDF Online Free | EditEverything',
    description: 'Insert document titles, page numbers, timestamps, and custom text to top and bottom margins of PDF documents.',
    canonical: `${BASE_URL}/header-footer`,
    keywords: 'add header to PDF, add footer to PDF, custom PDF header, PDF footer text, header and footer generator',
  },
  'bates-numbering': {
    title: 'Bates Numbering PDF Online Free - Legal Bates Stamping | EditEverything',
    description: 'Apply sequential Bates numbering and legal indexing to PDF documents. Customize prefixes, suffixes, digit length, and placement.',
    canonical: `${BASE_URL}/bates-numbering`,
    keywords: 'bates numbering PDF, legal bates stamping, sequential numbering PDF, bates stamp online free, legal document numbering',
  },
  'protect': {
    title: 'Password Protect PDF Online - Encrypt PDF Free | EditEverything',
    description: 'Secure your PDF files with strong password encryption and permission restrictions. Prevent unauthorized viewing, copying, or printing.',
    canonical: `${BASE_URL}/protect`,
    keywords: 'password protect PDF, encrypt PDF, lock PDF with password, set PDF password, secure PDF file',
  },
  'unlock': {
    title: 'Unlock PDF Online - Remove PDF Password & Restrictions | EditEverything',
    description: 'Remove password security and editing restrictions from your PDF files instantly in your browser.',
    canonical: `${BASE_URL}/unlock`,
    keywords: 'unlock PDF, remove PDF password, decrypt PDF, remove PDF security restrictions, unlock protected PDF',
  },
  'flatten': {
    title: 'Flatten PDF Online Free - Lock Form Fields & Annotations | EditEverything',
    description: 'Flatten interactive PDF forms, signatures, and annotations into non-editable static document layers to prevent tampering.',
    canonical: `${BASE_URL}/flatten`,
    keywords: 'flatten PDF, lock PDF form fields, make PDF non editable, flatten annotations, secure PDF forms',
  },
  'grayscale': {
    title: 'Grayscale PDF Online Free - Convert Color PDF to B&W | EditEverything',
    description: 'Convert color PDF documents to clean black and white or grayscale. Save printer toner and reduce file size effortlessly.',
    canonical: `${BASE_URL}/grayscale`,
    keywords: 'grayscale PDF, convert PDF to black and white, monochrome PDF, save printer ink PDF, black and white PDF converter',
  },
  'resize': {
    title: 'Resize PDF Page Dimensions Online - A4, Letter, Legal | EditEverything',
    description: 'Change PDF page size and aspect ratio to standard formats like A4, US Letter, Legal, or custom dimensions.',
    canonical: `${BASE_URL}/resize`,
    keywords: 'resize PDF pages, change PDF size to A4, convert Letter to A4, resize page dimensions, scale PDF pages',
  },
  'pdf-to-images': {
    title: 'Convert PDF to JPG / PNG Online Free | EditEverything',
    description: 'Convert and extract every page of your PDF into high-quality JPG or PNG images. Download individual pages or all as a ZIP file.',
    canonical: `${BASE_URL}/pdf-to-images`,
    keywords: 'PDF to JPG, PDF to PNG, convert PDF to image, export PDF pages as photos, high resolution PDF to image',
  },
  'images-to-pdf': {
    title: 'Convert JPG & PNG Images to PDF Online Free | EditEverything',
    description: 'Turn multiple JPG, PNG, or WebP images into a single combined PDF document. Reorder photos and adjust orientation easily.',
    canonical: `${BASE_URL}/images-to-pdf`,
    keywords: 'JPG to PDF, PNG to PDF, images to PDF, convert pictures to PDF, photos to single PDF',
  },
  'pdf-to-text': {
    title: 'Convert PDF to Text Online Free - Extract Text from PDF | EditEverything',
    description: 'Extract editable text from PDF documents quickly and accurately. Download as TXT or copy directly to clipboard.',
    canonical: `${BASE_URL}/pdf-to-text`,
    keywords: 'PDF to text, extract text from PDF, copy text from PDF, convert PDF to TXT, online PDF text extractor',
  },
  'ocr': {
    title: 'OCR Searchable PDF Online Free - Make Scanned PDF Searchable | EditEverything',
    description: 'Recognize text in scanned documents and images using browser-based AI OCR. Make non-selectable PDFs searchable and copyable.',
    canonical: `${BASE_URL}/ocr`,
    keywords: 'OCR PDF, searchable PDF, make scanned PDF searchable, extract text from scanned PDF, free OCR tool',
  },
  'metadata': {
    title: 'Edit PDF Metadata Online Free - Change Title, Author, Keywords | EditEverything',
    description: 'View and edit PDF metadata properties including Title, Author, Subject, Keywords, Creator, and Producer tags.',
    canonical: `${BASE_URL}/metadata`,
    keywords: 'edit PDF metadata, change PDF title, edit PDF author, modify PDF properties, clean PDF metadata',
  },
  'whiteout': {
    title: 'Whiteout & Redact PDF Online Free - Erase Sensitive Info | EditEverything',
    description: 'Permanently blackout or whiteout sensitive information, personal data, and confidential text in PDF documents with zero traces.',
    canonical: `${BASE_URL}/whiteout`,
    keywords: 'whiteout PDF, redact PDF, blackout PDF text, erase text in PDF, hide confidential info in PDF',
  },
  'fill-sign': {
    title: 'Fill & Sign PDF & Images Online Free - Electronic Signature | EditEverything',
    description: 'Fill out PDF forms or sign JPG/PNG images electronically. Type, draw, or upload your signature, pick dates, and place cleanly in your browser.',
    canonical: `${BASE_URL}/fill-sign`,
    keywords: 'fill and sign PDF, sign image online, add signature to photo, sign PDF online free, electronic signature PDF, fill PDF forms online',
  },
  'exam-photo-resizer': {
    title: 'Passport & Exam Photo / Signature Resizer Under 20KB & 50KB | EditEverything',
    description: 'Resize passport & exam photos or signatures to exact pixels and KB limits (under 20KB/50KB), whiten paper backgrounds, strip EXIF/GPS data, and export 4x6 sheets locally.',
    canonical: `${BASE_URL}/exam-photo-resizer`,
    keywords: 'exam photo resizer, resize signature under 20kb, passport photo maker 35x45mm, compress photo under 50kb, clean white signature background, strip exif metadata',
  },
};
