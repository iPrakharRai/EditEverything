import toolGuidesData from './toolGuides.json';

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

export const TOOL_GUIDES: Record<string, ToolGuideContent> =
  toolGuidesData as unknown as Record<string, ToolGuideContent>;

export function getToolGuide(toolId: string): ToolGuideContent {
  return TOOL_GUIDES[toolId] || DEFAULT_GUIDE;
}
