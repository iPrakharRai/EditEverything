/**
 * Google Analytics 4 event helpers (Production-only, zero localhost noise).
 */

function getCurrentToolId(): string {
  if (typeof window === 'undefined') return 'home';
  const slug = window.location.pathname.replace(/^\/+|\/+$/g, '').toLowerCase();
  return slug || 'home';
}

export function isProductionAnalyticsHost(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname.toLowerCase();
  return (
    host !== 'localhost' &&
    host !== '127.0.0.1' &&
    !host.endsWith('.local')
  );
}

export function trackAnalyticsEvent(
  eventName: string,
  params: Record<string, string | number | boolean> = {}
) {
  try {
    if (!isProductionAnalyticsHost()) return;
    const gtag = (window as any).gtag;
    if (typeof gtag !== 'function') return;

    gtag('event', eventName, {
      tool_id: getCurrentToolId(),
      ...params,
    });
  } catch {
    // Ignore errors when analytics is blocked by privacy extensions
  }
}

export function trackPageView(title: string, locationUrl: string, pagePath: string) {
  trackAnalyticsEvent('page_view', {
    page_title: title,
    page_location: locationUrl,
    page_path: pagePath,
  });
}

export function trackFileUpload(
  source: 'upload' | 'sample',
  filename: string,
  fileCount = 1
) {
  const ext = filename.split('.').pop()?.toLowerCase() || 'unknown';
  trackAnalyticsEvent('file_uploaded', {
    upload_source: source,
    file_extension: ext,
    file_count: fileCount,
  });
}

export function trackFileDownload(filename: string, mimeType = 'application/pdf') {
  const ext = filename.split('.').pop()?.toLowerCase() || 'unknown';
  trackAnalyticsEvent('file_downloaded', {
    file_extension: ext,
    mime_type: mimeType,
  });
}
