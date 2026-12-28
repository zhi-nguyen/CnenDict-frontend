'use client';

import { useEffect } from 'react';

const KEYBOARD_HEIGHT_THRESHOLD_PX = 120;
const MAX_NORMAL_ZOOM_SCALE = 1.05;
const APP_HEIGHT_CSS_VAR = '--app-height';
const APP_OFFSET_TOP_CSS_VAR = '--app-offset-top';
const KEYBOARD_OPEN_DATA_ATTR = 'keyboardOpen';

/**
 * Syncs the app shell height and top offset to `window.visualViewport`
 * when a mobile soft keyboard shrinks the visual viewport without resizing
 * the layout viewport (e.g. iOS Safari or WebViews ignoring `interactive-widget`).
 */
export default function MobileViewportFix() {
  useEffect(() => {
    const viewport = window.visualViewport;
    if (!viewport) return;

    const root = document.documentElement;
    let rafId: number | null = null;

    const clearViewportOverrides = () => {
      root.style.removeProperty(APP_HEIGHT_CSS_VAR);
      root.style.removeProperty(APP_OFFSET_TOP_CSS_VAR);
      delete root.dataset[KEYBOARD_OPEN_DATA_ATTR];
    };

    const syncViewport = () => {
      rafId = null;

      if (viewport.scale > MAX_NORMAL_ZOOM_SCALE) {
        clearViewportOverrides();
        return;
      }

      const heightDiff = window.innerHeight - viewport.height;
      const isKeyboardOverlaying = heightDiff > KEYBOARD_HEIGHT_THRESHOLD_PX;

      if (isKeyboardOverlaying) {
        root.style.setProperty(APP_HEIGHT_CSS_VAR, `${Math.round(viewport.height)}px`);
        root.style.setProperty(APP_OFFSET_TOP_CSS_VAR, `${Math.round(viewport.offsetTop)}px`);
        root.dataset[KEYBOARD_OPEN_DATA_ATTR] = 'true';
      } else {
        clearViewportOverrides();
      }
    };

    const scheduleSync = () => {
      if (rafId !== null) return;
      rafId = window.requestAnimationFrame(syncViewport);
    };

    syncViewport();
    viewport.addEventListener('resize', scheduleSync);
    viewport.addEventListener('scroll', scheduleSync);
    window.addEventListener('orientationchange', scheduleSync);

    return () => {
      if (rafId !== null) {
        window.cancelAnimationFrame(rafId);
      }
      viewport.removeEventListener('resize', scheduleSync);
      viewport.removeEventListener('scroll', scheduleSync);
      window.removeEventListener('orientationchange', scheduleSync);
      clearViewportOverrides();
    };
  }, []);

  return null;
}
