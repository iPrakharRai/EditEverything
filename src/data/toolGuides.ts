export interface ToolGuideSpecTable {
  title: string;
  caption?: string;
  headers: string[];
  rows: string[][];
}

export interface ToolGuideDemoImage {
  src: string;
  alt: string;
  caption: string;
  width: number;
  height: number;
}

export interface ToolGuideContent {
  summary: string;
  howTo: [string, string, string];
  useCases: string[];
  faqs: Array<{ q: string; a: string }>;
  related: Array<{ id: string; label: string }>;
  specTable?: ToolGuideSpecTable;
  demoImage?: ToolGuideDemoImage;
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
        q: 'How does in-place image text editing match the background?',
        a: 'EditEverything samples perimeter pixels around each detected word box to seamlessly fill behind the old word before rendering updated text.',
      },
      {
        q: 'Does OCR work if the image contains low resolution text?',
        a: 'Higher-contrast horizontal text (screenshots, scans, posters) gives the best recognition accuracy; tiny or heavily skewed text can still be masked and retyped manually.',
      },
    ],
    related: [
      { id: 'ocr', label: 'OCR Searchable PDF' },
      { id: 'edit', label: 'PDF Editor' },
      { id: 'exam-photo-resizer', label: 'Exam & Signature Prep' },
    ],
  },
  'invert-pdf': {
    summary:
      'Convert dark-mode or black-background PDF lecture slides, e-books, and scanned notes into clean printable white paper with crisp dark text—while preserving embedded color photos and diagrams.',
    howTo: [
      'Upload a dark PDF or image, or click Test with Sample Dark Mode PDF to preview immediately.',
      'Select Smart Clean Background (keeps embedded photos in true color) or High-Contrast Laser Print.',
      'Check the side-by-side Page 1 preview, fine-tune the threshold slider if needed, and download.',
    ],
    useCases: [
      'Printing dark-theme coding, university, or medical lecture slides without burning black printer ink.',
      'Turning chalkboard-style or night-mode research PDFs into eye-friendly white documents.',
    ],
    faqs: [
      {
        q: 'Will Smart Clean Background invert my charts and photographs into negatives?',
        a: 'No. Smart Clean detects dark uniform regions and light text separately from rich colorful imagery so attached photos keep natural colors.',
      },
      {
        q: 'Which mode saves the most toner on monochrome laser printers?',
        a: 'High-Contrast Laser Print converts the background to pure #FFFFFF white and text to sharp #000000 black.',
      },
    ],
    demoImage: {
      src: '/demos/invert-pdf-demo.webp',
      alt: 'Before and after example showing dark black lecture PDF slides converted to crisp printable white background using EditEverything Invert PDF',
      caption: 'Before vs. After: Dark-mode slides inverted to clean white printable paper while keeping diagrams clear.',
      width: 960,
      height: 480,
    },
    related: [
      { id: 'grayscale', label: 'Grayscale PDF' },
      { id: 'compress', label: 'Compress PDF' },
      { id: 'resize', label: 'Resize PDF to A4 / Letter' },
    ],
  },
  'exam-photo-resizer': {
    summary:
      'Prepare passport photos, exam portraits, and handwritten signatures for strict government and university application portals (under 20 KB or 50 KB), clean gray shadows, strip EXIF data, and export printable 4x6 sheets.',
    howTo: [
      'Upload your passport photo or handwritten signature photo (JPG, PNG, or WebP).',
      'Pick a target file size limit (10-20 KB for signatures, 20-50 KB or 300 KB for portraits) and toggle shadow whitening if needed.',
      'Verify exact output KB and pixel dimensions in the preview, then download the EXIF-stripped file or 4x6 printable sheet.',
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
    specTable: {
      title: 'Common Exam & Passport Photo Size Presets (Quick Reference)',
      caption: 'Always confirm dimensions and KB limits against your active official exam notification before submitting.',
      headers: ['Portal / Exam', 'Photo File Size & Aspect', 'Signature File Size', 'Recommended Tool Mode'],
      rows: [
        ['UPSC Civil Services / CDS / NDA', '20 KB – 300 KB (350×350 to 1000×1000 px)', '20 KB – 300 KB (Clean white paper)', 'Exam Photo + EXIF Strip'],
        ['SSC CGL / CHSL / MTS / GD', '20 KB – 50 KB (3.5 × 4.5 cm)', '10 KB – 20 KB (4.0 × 2.0 cm)', 'Under 50 KB + 20 KB Signature'],
        ['JEE Main / NEET UG (NTA)', '10 KB – 200 KB (Postcard 4×6 or 3.5×4.5 cm)', '4 KB – 30 KB (Clean black/blue ink)', 'Signature Shadow Clean + 4×6 Sheet'],
        ['IBPS / SBI Bank Exams', '20 KB – 50 KB (4.5 × 3.5 cm, 200×230 px)', '10 KB – 20 KB (140×60 px)', 'Exact Target KB + Clean White'],
        ['Indian Passport / Visa (35×45 mm)', 'Strict clear light background portrait', 'Dark crisp signature scan', '35×45 mm Preset + 4×6 Print Sheet'],
      ],
    },
    demoImage: {
      src: '/demos/exam-photo-demo.webp',
      alt: 'Before and after example showing dark paper signature cleaned to crisp pure white and compressed under 20 KB for exam portals',
      caption: 'Signature & Photo Prep: Clean gray phone-camera shadows to pure white and hit strict <20 KB / <50 KB portal byte limits locally.',
      width: 960,
      height: 480,
    },
    related: [
      { id: 'compress', label: 'Compress Images Under 50 KB' },
      { id: 'images-to-pdf', label: 'JPG to PDF' },
      { id: 'fill-sign', label: 'Fill & Sign' },
    ],
  },
  'compress': {
    summary:
      'Shrink oversized PDF reports cleanly or compress JPG, PNG, and WebP images strictly under 50 KB in High Compression mode for email attachments and portal uploads.',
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
      { id: 'exam-photo-resizer', label: 'Exam & Passport Photo Prep' },
      { id: 'merge', label: 'Merge PDF' },
      { id: 'grayscale', label: 'Grayscale PDF (Save Size & Ink)' },
    ],
  },
  'merge': {
    summary:
      'Combine multiple PDF documents into one unified PDF directly in your browser. Drag and reorder uploaded files or individual pages, preview counts, and export instantly with zero server uploads or page limits.',
    howTo: [
      'Select or drag-and-drop two or more PDF files into the merge workspace above.',
      'Drag files or pages into your desired sequence—combine resumes, certificates, IDs, or bank statements.',
      'Click Merge PDF to generate and download one single combined PDF locally.',
    ],
    useCases: [
      'Combining a cover letter, resume, and portfolio PDFs into one clean job application file.',
      'Merging monthly bank statements, GST invoices, or mark sheets for loan and college portals without cloud uploads.',
    ],
    faqs: [
      {
        q: 'Is there a limit on how many PDFs I can merge for free?',
        a: 'No daily cap, login wall, or file count paywall applies—browser memory comfortably handles most multi-file merges up to 200 combined pages.',
      },
      {
        q: 'Does merging PDFs reduce text crispness or vector links?',
        a: 'No. EditEverything merges underlying PDF page objects via pdf-lib so original text crispness and layouts stay intact.',
      },
    ],
    related: [
      { id: 'split', label: 'Split PDF Pages' },
      { id: 'delete-pages', label: 'Delete Unwanted Pages' },
      { id: 'compress', label: 'Compress Merged PDF' },
    ],
  },
  'split': {
    summary:
      'Separate a PDF into individual pages, extract exact page ranges (like pages 1-5, 8, 12-15), or export split documents bundled as a single ZIP archive—processed 100% locally in your browser.',
    howTo: [
      'Upload any multi-page PDF document directly inside your browser.',
      'Choose to extract custom page ranges, split every page into separate PDFs, or pick visual page thumbnails.',
      'Download individual extracted PDFs or a single convenient ZIP archive immediately.',
    ],
    useCases: [
      'Extracting only signed agreement pages or specific chapters out of a 100-page report.',
      'Separating multi-invoice PDF statements into standalone per-client files privately.',
    ],
    faqs: [
      {
        q: 'Can I extract non-consecutive pages into one new PDF?',
        a: 'Yes. Select custom ranges (e.g., 2, 5-7, 10) or click thumbnails visually to pull only those pages into a new file.',
      },
      {
        q: 'When splitting every page separately, how do I download them cleanly?',
        a: 'When creating multiple files at once, you can download each individually or bundle everything in one click as a ZIP archive.',
      },
    ],
    related: [
      { id: 'delete-pages', label: 'Delete Pages from PDF' },
      { id: 'merge', label: 'Merge PDF Files' },
      { id: 'crop', label: 'Crop PDF Margins' },
    ],
  },
  'crop': {
    summary:
      'Trim excessive white margins, scanner borders, or headers from PDF pages visually. Draw your custom crop box once on preview and apply cleanly across the current page or the entire PDF document.',
    howTo: [
      'Upload your PDF to view an interactive page canvas preview.',
      'Drag the corner crop handles around the exact content area you want to keep.',
      'Choose Apply to All Pages or Current Page Only and download your cleanly cropped PDF.',
    ],
    useCases: [
      'Trimming thick black scanner edges off scanned textbook chapters and handouts.',
      'Standardizing wide lecture slides or shipping labels before printing or reading on mobile.',
    ],
    faqs: [
      {
        q: 'Does cropping a PDF keep vector text sharp?',
        a: 'Yes. Cropping adjusts the PDF CropBox/MediaBox boundaries cleanly without rasterizing or blurring crisp vector fonts.',
      },
      {
        q: 'Can I crop sensitive letterhead edges permanently instead of just hiding margins?',
        a: 'For confidential text, combine with Whiteout & Redact or Flatten PDF so hidden regions cannot be inspected.',
      },
    ],
    related: [
      { id: 'resize', label: 'Resize PDF to A4 / Letter' },
      { id: 'delete-pages', label: 'Delete Blank Pages' },
      { id: 'whiteout', label: 'Whiteout & Redact PDF' },
    ],
  },
  'watermark': {
    summary:
      'Add custom diagonal or horizontal text watermarks—such as CONFIDENTIAL, DRAFT, or DO NOT COPY—or upload a logo image stamp across all or selected PDF pages locally with live preview.',
    howTo: [
      'Upload the PDF you want to brand or protect with a visible watermark.',
      'Type watermark text (or pick an image logo) and adjust font size, color, rotation angle, and opacity.',
      'Preview placement on the document and export your watermarked PDF cleanly.',
    ],
    useCases: [
      'Marking draft legal contracts, client proposals, and resumes with date or recipient watermarks.',
      'Applying subtle company logos or copyright stamps across shared pitch decks and study notes.',
    ],
    faqs: [
      {
        q: 'Can I control watermark transparency so document text stays easy to read?',
        a: 'Yes. Use the opacity slider (for example 15%–35%) so the stamp remains clearly visible without blocking underlying text.',
      },
      {
        q: 'Can I also flatten the PDF after adding a watermark?',
        a: 'Yes. Run Flatten PDF afterwards if you also want interactive form fields and annotations locked onto the page.',
      },
    ],
    related: [
      { id: 'protect', label: 'Password Protect PDF' },
      { id: 'header-footer', label: 'Header & Footer' },
      { id: 'bates-numbering', label: 'Bates Numbering' },
    ],
  },
  'delete-pages': {
    summary:
      'Visually inspect every page thumbnail of your PDF, click unwanted blank or duplicate pages to remove them, and save a lighter, clean PDF directly inside your browser.',
    howTo: [
      'Upload your PDF file to render live thumbnail previews for each page.',
      'Click the trash/remove button on any blank, cover, or unwanted pages (or enter page numbers).',
      'Click Apply & Download to export your cleaned PDF without those pages.',
    ],
    useCases: [
      'Removing blank trailing pages or instruction cover sheets before submitting PDFs online.',
      'Stripping confidential appendix pages from a contract before forwarding to external partners.',
    ],
    faqs: [
      {
        q: 'Does deleting pages affect remaining bookmarks or text quality?',
        a: 'Kept pages retain full original text sharpness, vector graphics, and layout formatting.',
      },
      {
        q: 'What is the difference between Delete Pages and Split PDF?',
        a: 'Use Delete Pages when you want to drop a few pages and keep one clean document; use Split PDF to separate a file into multiple standalone PDFs.',
      },
    ],
    related: [
      { id: 'split', label: 'Split & Extract Pages' },
      { id: 'rotate', label: 'Rotate PDF Pages' },
      { id: 'merge', label: 'Merge PDF' },
    ],
  },
  'unlock': {
    summary:
      'Remove password security and owner restrictions (printing, copying, or editing locks) from authorized PDF documents directly inside your browser—your password and file never leave your device.',
    howTo: [
      'Upload your password-protected PDF file into the local browser workspace.',
      'Enter the document password if prompted to verify authorized decryption.',
      'Download a clean, restriction-free PDF ready for printing, merging, or editing.',
    ],
    useCases: [
      'Unlocking Aadhaar, bank statement, PAN, or utility bill PDFs (that you already know the password for) so you can print or merge them.',
      'Removing copy/print owner restrictions from your own archived documents without uploading credentials online.',
    ],
    faqs: [
      {
        q: 'Is my bank statement or Aadhaar PDF password ever sent to a server?',
        a: 'Never. Password verification and PDF decryption happen 100% locally in your browser tab.',
      },
      {
        q: 'Can EditEverything bypass unknown passwords on strongly encrypted files?',
        a: 'If a PDF only has an owner restriction lock (blocking printing/copying), it can often unlock directly; strong AES user-open passwords require entering the authorized password.',
      },
    ],
    related: [
      { id: 'protect', label: 'Password Protect PDF' },
      { id: 'merge', label: 'Merge Unlocked PDFs' },
      { id: 'privacy-security', label: 'Zero-Upload Privacy Proof' },
    ],
  },
  'rotate': {
    summary:
      'Fix sideways or upside-down PDF scans permanently. Rotate single pages or the whole document 90° clockwise, 90° counterclockwise, or 180° inside your browser and save the permanent orientation.',
    howTo: [
      'Upload a PDF with sideways or upside-down scanned pages.',
      'Rotate individual page thumbnails or click Rotate All Left / Right / 180°.',
      'Download your permanently rotated PDF so every viewer opens pages upright.',
    ],
    useCases: [
      'Fixing landscape phone-scanned receipts, ID cards, or certificates saved sideways.',
      'Rotating mixed portrait-and-landscape appendix pages in a single multi-page report.',
    ],
    faqs: [
      {
        q: 'Does Rotate PDF stay rotated when opened in Chrome, Adobe, or Preview?',
        a: 'Yes. Rotation writes permanent PDF page rotation metadata directly into the saved file rather than temporary viewer state.',
      },
      {
        q: 'Can I rotate only page 3 without rotating pages 1 and 2?',
        a: 'Yes. Each thumbnail card has independent 90° left/right controls plus a global rotate-all shortcut.',
      },
    ],
    related: [
      { id: 'crop', label: 'Crop PDF' },
      { id: 'delete-pages', label: 'Delete Pages' },
      { id: 'resize', label: 'Resize to A4 / Letter' },
    ],
  },
  'metadata': {
    summary:
      'Inspect, update, or completely wipe hidden PDF document properties—Title, Author, Subject, Keywords, Creator, and Producer—in your browser before sharing sensitive files externally.',
    howTo: [
      'Upload any PDF file to immediately reveal all embedded document metadata fields.',
      'Edit Title, Author, Keywords, or click Clear All Metadata to strip hidden software/author traces.',
      'Save and download your clean PDF with updated or wiped metadata.',
    ],
    useCases: [
      'Removing personal username/Creator metadata from resumes, legal filings, or whistleblower documents before sharing.',
      'Setting accurate SEO PDF Titles and Authors on published whitepapers, brochures, and e-books.',
    ],
    faqs: [
      {
        q: 'Why strip Creator and Producer metadata before sending a PDF?',
        a: 'Default exports from Word, Chrome, or Photoshop often reveal software versions, author names, and internal file titles when inspected.',
      },
      {
        q: 'Does updating PDF metadata change the visual layout or fonts?',
        a: 'No. Only the PDF Info dictionary properties are modified; all visual page content stays untouched.',
      },
    ],
    related: [
      { id: 'whiteout', label: 'Whiteout & Redact' },
      { id: 'protect', label: 'Protect PDF' },
      { id: 'flatten', label: 'Flatten PDF' },
    ],
  },
  'flatten': {
    summary:
      'Lock interactive PDF form fields, checkboxes, annotations, and handwritten signatures permanently into static non-editable page content so recipients cannot accidentally change numbers or text.',
    howTo: [
      'Upload a completed PDF form, signed contract, or annotated document.',
      'Keep full-page visual raster flattening or standard form-field locking selected.',
      'Click Flatten & Download to generate a tamper-resistant static PDF.',
    ],
    useCases: [
      'Locking filled tax forms, job applications, and signed agreements before emailing clients or HR.',
      'Fixing broken checkbox or font rendering differences across macOS Preview, Chrome, and Windows viewers.',
    ],
    faqs: [
      {
        q: 'Why flatten a PDF after using Fill & Sign?',
        a: 'Flattening merges signature stamps and filled input text directly into the page layer so nobody can drag or alter form values.',
      },
      {
        q: 'Are flattened PDFs safe for printing and official uploads?',
        a: 'Yes—flattened PDFs print reliably across all printers and pass strict government portal PDF validation checks.',
      },
    ],
    related: [
      { id: 'fill-sign', label: 'Fill & Sign PDF' },
      { id: 'whiteout', label: 'Whiteout & Redact' },
      { id: 'compress', label: 'Compress Flattened PDF' },
    ],
  },
  'resize': {
    summary:
      'Convert and standardize mixed PDF page dimensions to uniform A4, US Letter, Legal, A3, or custom dimensions—centered and scaled cleanly in your browser for uniform printing.',
    howTo: [
      'Upload a PDF containing mixed paper sizes or oversized pages.',
      'Select a target standard preset (A4, Letter, Legal, A5) or enter custom width/height dimensions.',
      'Export and download a clean PDF where every page matches uniform size and aspect ratio.',
    ],
    useCases: [
      'Converting US Letter documents to A4 paper (or A4 to US Letter) before printing cleanly.',
      'Standardizing merged PDFs built from receipts, wide spreadsheets, and mobile screenshots to uniform A4.',
    ],
    faqs: [
      {
        q: 'Does resizing to A4 crop my text off the edges?',
        a: 'No. Pages are proportionally scaled and centered onto the target A4 or Letter sheet so content fits cleanly without clipping.',
      },
      {
        q: 'Can I merge differently sized PDFs first and then resize them all together?',
        a: 'Yes! Use Merge PDF first, then drop the combined file here to unify every page to A4 or Letter in seconds.',
      },
    ],
    related: [
      { id: 'crop', label: 'Crop PDF Margins' },
      { id: 'merge', label: 'Merge PDF' },
      { id: 'grayscale', label: 'Grayscale for Print' },
    ],
  },
  'header-footer': {
    summary:
      'Add clean customizable Headers and Footers—document titles, confidential notices, dates, and Page X of Y numbering—across top and bottom margins of PDF files in your browser.',
    howTo: [
      'Upload your PDF document into the Header & Footer tool.',
      'Type left, center, or right header and footer text (with dynamic {{page}} and {{total}} tokens), plus font size and margin.',
      'Export and download your consistently formatted PDF immediately.',
    ],
    useCases: [
      'Adding confidential disclaimers, draft timestamps, and company names to legal briefs or policies.',
      'Inserting running chapter titles and Page X of Y footers across multi-author reports.',
    ],
    faqs: [
      {
        q: 'Can I skip the title cover page when adding headers and footers?',
        a: 'Yes. Set Start From Page (e.g., page 2) so your cover page remains clean.',
      },
      {
        q: 'Can I combine dynamic page numbers with custom footer text?',
        a: 'Yes—use tokens like Page {page} of {total} alongside your document or client name.',
      },
    ],
    related: [
      { id: 'page-numbers', label: 'Page Numbers' },
      { id: 'bates-numbering', label: 'Bates Numbering' },
      { id: 'watermark', label: 'Watermark PDF' },
    ],
  },
  'grayscale': {
    summary:
      'Convert full-color PDF documents into crisp black-and-white / grayscale pages inside your browser to cut color toner cost and reduce bloated PDF file sizes.',
    howTo: [
      'Upload any color PDF report, presentation, or brochure.',
      'Adjust contrast or select standard luminance grayscale rendering locally.',
      'Download your crisp black-and-white PDF immediately with zero uploads.',
    ],
    useCases: [
      'Converting color PDFs to pure grayscale before bulk office printing or copying.',
      'Reducing file size on image-heavy color scans for portal submission limits.',
    ],
    faqs: [
      {
        q: 'Should I use Grayscale PDF or Invert Dark PDF for dark slides?',
        a: 'If your slides have a black background, run Invert & Clean Dark PDF first to turn black into white, then Grayscale if you want monochrome printing.',
      },
      {
        q: 'Are embedded images also converted to grayscale?',
        a: 'Yes. Both colored page backgrounds and images convert smoothly to balanced grayscale tones.',
      },
    ],
    related: [
      { id: 'invert-pdf', label: 'Invert Dark PDF to White' },
      { id: 'compress', label: 'Compress PDF' },
      { id: 'resize', label: 'Resize PDF to A4' },
    ],
  },
  'whiteout': {
    summary:
      'Mask or permanently blackout sensitive details—SSNs, phone numbers, account numbers, salaries, or outdated paragraphs—on PDF pages inside your browser before flattening and sharing.',
    howTo: [
      'Upload the confidential PDF document you want to whiteout or redact.',
      'Select solid Whiteout (#FFFFFF) or Blackout Redaction (#000000) and drag boxes over sensitive details.',
      'Save & Download your flattened redacted PDF locally with zero server uploads.',
    ],
    useCases: [
      'Hiding account numbers, home addresses, and phone numbers on invoices or bank proofs.',
      'Redacting confidential pricing or names from resumes, NDAs, and HR files.',
    ],
    faqs: [
      {
        q: 'How does EditEverything ensure redacted text cannot simply be copied underneath?',
        a: 'Pages with redactions can be rasterized/flattened directly into clean image-backed pages so hidden original text streams are stripped.',
      },
      {
        q: 'Should I also strip document metadata before sharing a redacted PDF?',
        a: 'Yes—running Edit PDF Metadata afterwards clears hidden Author or Subject tags.',
      },
    ],
    related: [
      { id: 'metadata', label: 'Strip PDF Metadata' },
      { id: 'flatten', label: 'Flatten PDF' },
      { id: 'protect', label: 'Password Protect PDF' },
    ],
  },
  'fill-sign': {
    summary:
      'Fill PDF forms and sign PDF documents or JPG/PNG images electronically in seconds. Type a cursive signature, draw smoothly with mouse or touch, or upload a clean signature image with zero watermarks.',
    howTo: [
      'Upload any PDF agreement, form, or PNG/JPG image directly inside your browser.',
      'Create your signature (Type, Draw, or Upload PNG/JPG) plus date stamps and checkmarks.',
      'Place, drag, and resize fields on the document and export immediately.',
    ],
    useCases: [
      'Signing NDAs, offer letters, rental leases, and consent forms on laptop or phone.',
      'Adding signatures and dates onto JPG/PNG screenshots and scanned forms without printing.',
    ],
    faqs: [
      {
        q: 'Are typed or drawn signatures stored on your servers?',
        a: 'No. Signatures are generated in browser memory only and never uploaded.',
      },
      {
        q: 'Do you place a "Signed with..." branding watermark on exported contracts?',
        a: 'No. Exported agreements are 100% clean with zero promotional watermarks.',
      },
    ],
    related: [
      { id: 'flatten', label: 'Flatten Signed PDF' },
      { id: 'exam-photo-resizer', label: 'Clean Signature Under 20 KB' },
      { id: 'edit', label: 'Full PDF Editor' },
    ],
  },
  'pdf-to-images': {
    summary:
      'Render and export every PDF page as crisp high-resolution JPG or PNG images directly in your browser. Adjust DPI/scale quality and download individual pages or all pages inside one ZIP file.',
    howTo: [
      'Upload the PDF file whose pages you want converted into PNG or JPG images.',
      'Choose PNG (lossless text) or JPG format plus resolution quality.',
      'Preview rendered pages and download individually or together as a ZIP archive.',
    ],
    useCases: [
      'Turning PDF portfolio slides or infographics into crisp images for Instagram, LinkedIn, or WhatsApp.',
      'Converting single certificate PDF pages into JPG uploads required by government forms.',
    ],
    faqs: [
      {
        q: 'Should I pick PNG or JPG when exporting a PDF page with text?',
        a: 'Pick PNG for ultra-sharp text and line diagrams; pick JPG when smaller file size is required for portal uploads.',
      },
      {
        q: 'Can I compress the exported JPG under 50 KB right after?',
        a: 'Yes—open Compress PDF & Images or Exam Photo Prep to hit strict <50 KB limits.',
      },
    ],
    related: [
      { id: 'images-to-pdf', label: 'JPG / PNG to PDF' },
      { id: 'compress', label: 'Compress Images Under 50 KB' },
      { id: 'exam-photo-resizer', label: 'Exam & Passport Photo Prep' },
    ],
  },
  'images-to-pdf': {
    summary:
      'Convert multiple JPG, PNG, or WebP images into one cleanly formatted PDF document inside your browser. Reorder photos, adjust page orientation and margins, and download without watermarks.',
    howTo: [
      'Select or drag-and-drop multiple JPG, PNG, or WebP photos (mark sheets, notes, receipts).',
      'Drag thumbnails to set page order and choose Fit to Image or A4 / Letter layout.',
      'Click Convert to PDF and download your unified PDF immediately.',
    ],
    useCases: [
      'Combining photographed handwritten assignments, lab notes, or KYC documents into one PDF.',
      'Packaging product photos or scanned invoices into a clean shareable PDF portfolio.',
    ],
    faqs: [
      {
        q: 'Can I mix PNG screenshots and mobile JPG photos in one PDF?',
        a: 'Yes. JPG, PNG, and WebP images can all be combined into a single PDF seamlessly.',
      },
      {
        q: 'Will my photos stay private during conversion?',
        a: 'Yes. Every image is embedded into the PDF directly inside browser memory with zero network uploads.',
      },
    ],
    related: [
      { id: 'pdf-to-images', label: 'PDF to JPG / PNG' },
      { id: 'compress', label: 'Compress Output PDF' },
      { id: 'ocr', label: 'Make Scans Searchable (OCR)' },
    ],
  },
  'pdf-to-text': {
    summary:
      'Extract clean readable plain text and paragraphs from PDF documents locally inside your browser. Copy extracted contents in one click or save as a `.txt` file without external file uploads.',
    howTo: [
      'Upload a text-based PDF document into the workspace above.',
      'EditEverything parses every page locally via PDF.js and preserves clean paragraph breaks.',
      'Click Copy All Text or Download .txt to export immediately.',
    ],
    useCases: [
      'Pulling clean paragraphs out of multi-column research papers, resumes, or invoices.',
      'Extracting raw text cleanly when PDF viewers mess up line spacing during manual copy-paste.',
    ],
    faqs: [
      {
        q: 'What if my PDF is a scanned image with zero selectable text?',
        a: 'If your PDF contains scanned photos without a text layer, use our OCR Searchable PDF tool to extract text via WASM OCR.',
      },
      {
        q: 'Does PDF to Text send document paragraphs to AI servers?',
        a: 'No. Extraction runs 100% locally via PDF.js inside your own browser tab.',
      },
    ],
    related: [
      { id: 'ocr', label: 'OCR Searchable PDF' },
      { id: 'image-text-editor', label: 'Edit Text in Image (OCR)' },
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
  'page-numbers': {
    summary:
      'Insert clean sequential page numbers (`1, 2, 3...` or `Page 1 of N`) onto PDF margins with custom starting numbers, font sizes, and top/bottom corner alignment locally in your browser.',
    howTo: [
      'Upload your PDF document into the Page Numbers workspace.',
      'Pick margin position (Top/Bottom, Left/Center/Right), format style, and starting page.',
      'Preview and download your cleanly numbered PDF with zero watermarks.',
    ],
    useCases: [
      'Adding professional pagination to compiled theses, appendices, and combined contract packets.',
      'Starting numbering at page 2 (or page N) after a separate cover sheet.',
    ],
    faqs: [
      {
        q: 'Can I format numbers as "Page X of Y"?',
        a: 'Yes. Choose either simple digits (1, 2, 3) or full "Page 1 of N" formatting options.',
      },
      {
        q: 'Do you need Bates-style legal prefixes like CASE-0001?',
        a: 'Use our Bates Numbering tool for zero-padded legal exhibit stamps with custom prefixes and suffixes.',
      },
    ],
    related: [
      { id: 'header-footer', label: 'Header & Footer' },
      { id: 'bates-numbering', label: 'Bates Numbering' },
      { id: 'merge', label: 'Merge PDFs First' },
    ],
  },
  'bates-numbering': {
    summary:
      'Apply sequential, zero-padded legal Bates numbering (`EXH-0001`, `CASE-0002`, etc.) across court exhibits, discovery disclosures, and audit binders completely privately inside your browser.',
    howTo: [
      'Upload your confidential legal PDF binder or exhibit packet.',
      'Set prefix, suffix, digit padding (e.g., 4 or 6 digits), starting number, and corner position.',
      'Stamp and download your Bates-indexed PDF locally with zero third-party exposure.',
    ],
    useCases: [
      'Preparing court discovery exhibits, arbitrations, and due-diligence data room binders.',
      'Ensuring confidential case filings are never uploaded to external legal SaaS portals.',
    ],
    faqs: [
      {
        q: 'Why run Bates numbering locally instead of cloud tools?',
        a: 'Legal discovery exhibits often carry strict privilege rules; running locally ensures zero third-party transmission.',
      },
      {
        q: 'Can I continue numbering from a previous exhibit packet?',
        a: 'Yes—set any custom Starting Number (such as 145) so consecutive binders stay in sequence.',
      },
    ],
    related: [
      { id: 'page-numbers', label: 'Standard Page Numbers' },
      { id: 'header-footer', label: 'Header & Footer' },
      { id: 'whiteout', label: 'Whiteout & Redact' },
    ],
  },
  'protect': {
    summary:
      'Encrypt and password-protect PDF documents locally inside your browser—add opening user passwords and owner permissions before emailing sensitive financial or personal files.',
    howTo: [
      'Upload the confidential PDF you want to lock with a password.',
      'Enter a strong password and configure optional document protection controls.',
      'Download your encrypted PDF—your password and document never leave your browser.',
    ],
    useCases: [
      'Locking salary slips, tax returns, resumes, or ID proofs before emailing or cloud backup.',
      'Protecting PDF drafts before sharing links over messaging apps.',
    ],
    faqs: [
      {
        q: 'Does EditEverything see or store the password I set?',
        a: 'Never. Encryption executes completely inside local browser memory and passwords cannot be recovered by us.',
      },
      {
        q: 'Can I remove the password later if I know it?',
        a: 'Yes—use our Unlock PDF tool anytime with the authorized password.',
      },
    ],
    related: [
      { id: 'unlock', label: 'Unlock PDF' },
      { id: 'whiteout', label: 'Whiteout & Redact' },
      { id: 'metadata', label: 'Strip Metadata' },
    ],
  },
};

export function getToolGuide(toolId: string): ToolGuideContent {
  return TOOL_GUIDES[toolId] || DEFAULT_GUIDE;
}
