(() => {
  const hostId = 'quick-notes-floating-host';
  if (document.getElementById(hostId)) return;

  const host = document.createElement('div');
  host.id = hostId;
  const shadow = host.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = `
    :host { all: initial; }
    iframe { position: fixed; z-index: 2147483647; right: 24px; bottom: 16px;
      width: 260px; height: 45vh; max-width: calc(100vw - 48px);
      border: 0; background: transparent; color-scheme: light dark; }
    iframe.wide { width: 400px; }
    iframe.tall { height: min(90vh, calc(100vh - 16px)); }
    @media (width < 1536px) { iframe { display: none; } }
  `;
  const frame = document.createElement('iframe');
  frame.src = chrome.runtime.getURL('note.html');
  frame.title = 'Quick Notes';
  const extensionOrigin = chrome.runtime.getURL('').replace(/\/$/, '');
  shadow.append(style, frame);
  document.documentElement.append(host);
  new MutationObserver(() => {
    if (!host.isConnected && !document.getElementById(hostId)) document.documentElement.append(host);
  }).observe(document.documentElement, { childList: true });

  function updateSizes(settings) {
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

  let previousFocus = null;
  let pageComposing = false;
  document.addEventListener('compositionstart', () => { pageComposing = true; }, true);
  document.addEventListener('compositionend', () => { pageComposing = false; }, true);
  document.addEventListener('focusin', event => {
    if (event.target === host && event.relatedTarget instanceof HTMLElement) previousFocus = event.relatedTarget;
    else if (event.target !== host && event.target instanceof HTMLElement) previousFocus = event.target;
  }, true);
  document.addEventListener('keydown', event => {
    if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        event.code !== 'KeyN' || event.key.toLowerCase() !== 'n' ||
        event.getModifierState('AltGraph') || event.repeat || event.isComposing || pageComposing ||
        frame.getClientRects().length === 0) return;
    event.preventDefault();
    event.stopImmediatePropagation();
    if (document.activeElement instanceof HTMLElement && document.activeElement !== host) {
      previousFocus = document.activeElement;
    }
    frame.contentWindow.postMessage({ type: 'quick-notes-focus' }, extensionOrigin);
  }, true);
  window.addEventListener('message', event => {
    if (event.source !== frame.contentWindow || event.origin !== extensionOrigin ||
        event.data?.type !== 'quick-notes-restore') return;
    if (previousFocus?.isConnected && typeof previousFocus.focus === 'function') {
      previousFocus.focus({ preventScroll: true });
    }
    if (document.activeElement === host) frame.blur();
  });
})();
