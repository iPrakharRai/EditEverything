import React from 'react';

/**
 * Intercepts standard left-clicks for instant SPA navigation while keeping
 * real <a href="..."> semantics for search crawlers and modifier-key new-tab clicks.
 */
export function handleSpaNavigation(
  e: React.MouseEvent<HTMLAnchorElement>,
  navigate: () => void
) {
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
    return;
  }
  e.preventDefault();
  navigate();
}
