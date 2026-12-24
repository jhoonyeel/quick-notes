import { FOCUS_NOTE, NOTE_PAGE, RESTORE_FOCUS, SET_COLLAPSED, isFocusShortcut, shouldIgnoreShortcut } from './shared';

(() => {
  const HOST_ID = 'quick-notes-floating-host';
  if (document.getElementById(HOST_ID)) return;

  const host = document.createElement('div');
  host.id = HOST_ID;
  const shadow = host.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = `
    :host { all: initial; }
    iframe { position: fixed; z-index: 2147483647; right: 24px; bottom: 16px;
      width: 260px; height: 45vh; max-width: calc(100vw - 48px);
      border: 0; background: transparent; color-scheme: light dark; }
    iframe.wide { width: 400px; }
    iframe.tall { height: min(90vh, calc(100vh - 16px)); }
    iframe.collapsed { width: 40px; height: 40px; }
    @media (width < 1536px) { iframe { display: none; } }
  `;
  const frame = document.createElement('iframe');
  frame.src = chrome.runtime.getURL(NOTE_PAGE);
  frame.title = 'Quick Notes';
  const extensionOrigin = chrome.runtime.getURL('').replace(/\/$/, '');
  shadow.append(style, frame);
  document.documentElement.append(host);
  new MutationObserver(() => {
    if (!host.isConnected && !document.getElementById(HOST_ID)) document.documentElement.append(host);
  }).observe(document.documentElement, { childList: true });

  function updateSizes(settings: { widthExpanded: boolean; heightExpanded: boolean }) {
    frame.classList.toggle('wide', settings.widthExpanded !== false);
    frame.classList.toggle('tall', settings.heightExpanded === true);
  }
  let widthExpanded = true;
  let heightExpanded = false;
  let widthChanged = false;
  let heightChanged = false;
  chrome.storage.local.get(['widthExpanded', 'heightExpanded']).then(settings => {
    if (!widthChanged) widthExpanded = settings.widthExpanded !== false;
    if (!heightChanged) heightExpanded = settings.heightExpanded === true;
    updateSizes({ widthExpanded, heightExpanded });
  });
  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local') return;
    if ('widthExpanded' in changes) { widthExpanded = changes.widthExpanded.newValue !== false; widthChanged = true; }
    if ('heightExpanded' in changes) { heightExpanded = changes.heightExpanded.newValue === true; heightChanged = true; }
    updateSizes({ widthExpanded, heightExpanded });
  });
  updateSizes({ widthExpanded, heightExpanded });

  let previousFocus: HTMLElement | null = null;
  let pageComposing = false;
  document.addEventListener('compositionstart', () => { pageComposing = true; }, true);
  document.addEventListener('compositionend', () => { pageComposing = false; }, true);
  document.addEventListener('focusin', e => {
    if (e.target === host && e.relatedTarget instanceof HTMLElement) previousFocus = e.relatedTarget;
    else if (e.target !== host && e.target instanceof HTMLElement) previousFocus = e.target;
  }, true);
  document.addEventListener('keydown', e => {
    if (!isFocusShortcut(e) || shouldIgnoreShortcut(e, pageComposing) ||
        frame.getClientRects().length === 0) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (document.activeElement instanceof HTMLElement && document.activeElement !== host) {
      previousFocus = document.activeElement;
    }
    frame.contentWindow?.postMessage({ type: FOCUS_NOTE }, extensionOrigin);
  }, true);
  window.addEventListener('message', e => {
    if (e.source !== frame.contentWindow || e.origin !== extensionOrigin) return;
    if (e.data?.type === SET_COLLAPSED && typeof e.data.collapsed === 'boolean') {
      frame.classList.toggle('collapsed', e.data.collapsed);
      return;
    }
    if (e.data?.type !== RESTORE_FOCUS) return;
    if (previousFocus?.isConnected && typeof previousFocus.focus === 'function') {
      previousFocus.focus({ preventScroll: true });
    }
    if (document.activeElement === host) frame.blur();
  });
})();
