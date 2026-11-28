import { useEffect } from 'react';
import { TOOL_SEO_MAP, DEFAULT_SEO, BASE_URL } from '../data/seoData';

interface SeoHeadProps {
  activeToolId: string | null;
}

export function SeoHead({ activeToolId }: SeoHeadProps) {
  useEffect(() => {
    if (typeof document === 'undefined') return;

    const meta = activeToolId && TOOL_SEO_MAP[activeToolId]
      ? TOOL_SEO_MAP[activeToolId]
      : DEFAULT_SEO;

    // 1. Update Document Title
    document.title = meta.title;

    // 2. Helper to set or create meta tag
    const setMetaTag = (selector: string, attribute: 'name' | 'property', attrValue: string, content: string) => {
      let el = document.querySelector(selector) as HTMLMetaElement | null;
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attribute, attrValue);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    // 3. Update Canonical Tag
    let canonicalLink = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonicalLink) {
      canonicalLink = document.createElement('link');
      canonicalLink.setAttribute('rel', 'canonical');
      document.head.appendChild(canonicalLink);
    }
    canonicalLink.setAttribute('href', meta.canonical);

    // 4. Update Meta Description and Keywords
    setMetaTag('meta[name="description"]', 'name', 'description', meta.description);
    if (meta.keywords) {
      setMetaTag('meta[name="keywords"]', 'name', 'keywords', meta.keywords);
    }

    // 5. Update OpenGraph Tags
    setMetaTag('meta[property="og:title"]', 'property', 'og:title', meta.title);
    setMetaTag('meta[property="og:description"]', 'property', 'og:description', meta.description);
    setMetaTag('meta[property="og:url"]', 'property', 'og:url', meta.canonical);

    // 6. Update Twitter Card Tags
    setMetaTag('meta[name="twitter:title"]', 'name', 'twitter:title', meta.title);
    setMetaTag('meta[name="twitter:description"]', 'name', 'twitter:description', meta.description);
    setMetaTag('meta[name="twitter:url"]', 'name', 'twitter:url', meta.canonical);

    // 7. Track SPA Page View in Google Analytics 4 (if loaded)
    try {
      if (typeof window !== 'undefined' && typeof (window as any).gtag === 'function') {
        const pagePath = activeToolId ? `/${activeToolId}` : '/';
        (window as any).gtag('event', 'page_view', {
          page_title: meta.title,
          page_location: meta.canonical,
          page_path: pagePath,
        });
      }
    } catch {
      // Ignore tracking errors if blocked by client extension
    }
  }, [activeToolId]);

  return null;
}
