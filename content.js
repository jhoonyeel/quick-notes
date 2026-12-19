(() => {
  const hostId = 'quick-notes-floating-host';
  if (document.getElementById(hostId)) return;

  const host = document.createElement('div');
  host.id = hostId;
  const shadow = host.attachShadow({ mode: 'closed' });
  const style = document.createElement('style');
  style.textContent = `
    :host { all: initial; color-scheme: light dark; }
    .note-container {
      position: fixed; z-index: 2147483647; right: 24px; bottom: 16px;
      width: 260px; height: 45vh; max-width: calc(100vw - 48px);
      box-sizing: border-box;
      display: flex; flex-direction: column;
      border: 1px solid #d1d5db; border-radius: 10px;
      background: #fff; color: #202124;
      box-shadow: 0 1px 4px #0000000f; overflow: hidden;
      font: 14px/1.4 system-ui, sans-serif;
    }
    .note-container.wide { width: 400px; }
    .note-container.tall { height: min(90vh, calc(100vh - 16px)); }
    .controls { position: absolute; top: 5px; right: 6px; display: flex; gap: 2px; }
    button { width: 28px; height: 28px; padding: 0; border: 0; border-radius: 5px;
      background: transparent; color: inherit; cursor: pointer; font: 18px/1 system-ui, sans-serif; }
    button:hover, button:focus-visible { background: #8883; }
    button:focus-visible { outline: 2px solid currentColor; }
    textarea {
      box-sizing: border-box; display: block; width: 100%; flex: 1; min-height: 0;
      padding: 38px 12px 10px; border: 0; outline: 0;
      resize: none; overflow-y: auto; background: transparent; color: inherit;
      font: inherit; line-height: inherit;
    }
    textarea::placeholder { color: #777; }
    .status:not(:empty) { padding: 0 12px 8px; color: #b42318; font-size: 12px; }
    @media (prefers-color-scheme: dark) {
      .note-container { border-color: #555b65; background: #25282e; color: #f1f3f4; box-shadow: 0 1px 4px #00000033; }
      textarea::placeholder { color: #aaa; }
      .status:not(:empty) { color: #ff9b91; }
    }
    @media (width < 1536px) { .note-container { display: none; } }
  `;
  const container = document.createElement('div');
  container.className = 'note-container';
  const controls = document.createElement('div');
  controls.className = 'controls';
  const widthButton = document.createElement('button');
  const heightButton = document.createElement('button');
  widthButton.type = heightButton.type = 'button';
  widthButton.textContent = '↔';
  heightButton.textContent = '↕';
  controls.append(widthButton, heightButton);
  const note = document.createElement('textarea');
  note.setAttribute('aria-label', 'Quick Notes');
  note.placeholder = '여기에 메모하세요…';
  note.spellcheck = false;
  note.disabled = true;
  const status = document.createElement('div');
  status.className = 'status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  container.append(controls, note, status);
  shadow.append(style, container);
  document.documentElement.append(host);

  // Keep page-level keyboard and input handlers from interfering with the note.
  // Propagation is stopped without cancelling the textarea's native input.
  for (const type of ['keydown', 'keyup', 'beforeinput', 'input']) {
    shadow.addEventListener(type, event => event.stopPropagation());
  }

  // The host is outside the app root, but restore it if the page removes it.
  new MutationObserver(() => {
    if (!host.isConnected && !document.getElementById(hostId)) {
      document.documentElement.append(host);
    }
  }).observe(document.documentElement, { childList: true });

  let previousFocus = null;
  let pageComposing = false;
  document.addEventListener('compositionstart', () => { pageComposing = true; }, true);
  document.addEventListener('compositionend', () => { pageComposing = false; }, true);
  document.addEventListener('focusin', event => {
    if (event.target === host && event.relatedTarget && event.relatedTarget !== host) {
      previousFocus = event.relatedTarget;
    }
  }, true);
  document.addEventListener('keydown', event => {
    if (!event.altKey || event.ctrlKey || event.metaKey || event.shiftKey ||
        event.code !== 'KeyN' || event.key.toLowerCase() !== 'n' ||
        event.getModifierState('AltGraph') || event.repeat || event.isComposing || pageComposing) return;
    if (note.disabled || container.getClientRects().length === 0) return;

    event.preventDefault();
    event.stopImmediatePropagation();
    if (document.activeElement === host) {
      if (previousFocus && previousFocus.isConnected && typeof previousFocus.focus === 'function') {
        previousFocus.focus({ preventScroll: true });
        if (document.activeElement === host) shadow.activeElement?.blur();
      } else {
        shadow.activeElement?.blur();
      }
      return;
    }
    previousFocus = document.activeElement;
    const start = note.selectionStart;
    const end = note.selectionEnd;
    const direction = note.selectionDirection;
    const scrollTop = note.scrollTop;
    note.focus({ preventScroll: true });
    note.setSelectionRange(start, end, direction);
    note.scrollTop = scrollTop;
  }, true);

  let composing = false;
  let initializing = true;
  let initialChange;
  let revision = 0;
  const writer = crypto.randomUUID();

  let widthExpanded = true;
  let heightExpanded = false;
  let widthChanged = false;
  let heightChanged = false;

  function renderSizes() {
    container.classList.toggle('wide', widthExpanded);
    container.classList.toggle('tall', heightExpanded);
    const widthLabel = widthExpanded ? '가로 크기 줄이기' : '가로 크기 늘리기';
    const heightLabel = heightExpanded ? '세로 크기 줄이기' : '세로 크기 늘리기';
    widthButton.title = widthLabel;
    widthButton.setAttribute('aria-label', widthLabel);
    widthButton.setAttribute('aria-pressed', String(widthExpanded));
    heightButton.title = heightLabel;
    heightButton.setAttribute('aria-label', heightLabel);
    heightButton.setAttribute('aria-pressed', String(heightExpanded));
  }

  // Keep the text selection and IME focus when using a pointer on a control.
  controls.addEventListener('mousedown', event => event.preventDefault());
  widthButton.addEventListener('click', () => {
    widthChanged = true;
    widthExpanded = !widthExpanded;
    renderSizes();
    chrome.storage.local.set({ widthExpanded }).catch(() => {
      status.textContent = '크기 설정을 저장하지 못했습니다.';
    });
  });
  heightButton.addEventListener('click', () => {
    heightChanged = true;
    heightExpanded = !heightExpanded;
    renderSizes();
    chrome.storage.local.set({ heightExpanded }).catch(() => {
      status.textContent = '크기 설정을 저장하지 못했습니다.';
    });
  });
  renderSizes();
  chrome.storage.local.get(['widthExpanded', 'heightExpanded']).then(settings => {
    if (!widthChanged) widthExpanded = settings.widthExpanded !== false;
    if (!heightChanged) heightExpanded = settings.heightExpanded === true;
    renderSizes();
  }).catch(() => { status.textContent = '크기 설정을 불러오지 못했습니다.'; });

  function applyRemote(value) {
    if (value === note.value) return;
    const start = note.selectionStart;
    const end = note.selectionEnd;
    note.value = value;
    note.setSelectionRange(Math.min(start, value.length), Math.min(end, value.length));
  }

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !changes.note) return;
    const record = changes.note.newValue;
    if (record?.writer === writer) return;
    const value = typeof record === 'string' ? record : (record?.text ?? '');
    if (initializing) initialChange = value;
    else if (!composing) applyRemote(value);
  });

  async function save() {
    const current = ++revision;
    try {
      await chrome.storage.local.set({ note: { text: note.value, writer } });
      if (current === revision) status.textContent = '';
    } catch {
      if (current === revision) status.textContent = '저장하지 못했습니다. 내용을 복사한 뒤 페이지를 새로고침하세요.';
    }
  }

  note.addEventListener('compositionstart', () => { composing = true; });
  note.addEventListener('compositionend', () => { composing = false; save(); });
  note.addEventListener('input', () => { save(); });

  chrome.storage.local.get('note').then(({ note: value }) => {
    initializing = false;
    note.value = initialChange ?? (typeof value === 'string' ? value : (value?.text ?? ''));
    note.disabled = false;
  }).catch(() => {
    status.textContent = '메모를 불러오지 못했습니다. 페이지를 새로고침하세요.';
  });
})();
