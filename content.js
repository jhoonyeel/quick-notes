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
      position: fixed; z-index: 2147483647; right: 16px; bottom: 16px;
      width: 240px; max-width: calc(100vw - 32px);
      display: flex; flex-direction: column;
      border: 1px solid #d1d5db; border-radius: 10px;
      background: #fff; color: #202124;
      box-shadow: 0 3px 14px #0003; overflow: hidden;
      font: 14px/1.4 system-ui, sans-serif;
    }
    textarea {
      box-sizing: border-box; display: block; width: 100%; min-height: 60px;
      max-height: min(40vh, 320px); padding: 10px 12px; border: 0; outline: 0;
      resize: none; overflow-y: auto; background: transparent; color: inherit;
      font: inherit; line-height: inherit;
    }
    textarea::placeholder { color: #777; }
    .status:not(:empty) { padding: 0 12px 8px; color: #b42318; font-size: 12px; }
    @media (prefers-color-scheme: dark) {
      .note-container { border-color: #555b65; background: #25282e; color: #f1f3f4; }
      textarea::placeholder { color: #aaa; }
      .status:not(:empty) { color: #ff9b91; }
    }
    @media (max-width: 1279px) { .note-container { display: none; } }
  `;
  const container = document.createElement('div');
  container.className = 'note-container';
  const note = document.createElement('textarea');
  note.setAttribute('aria-label', 'Quick Notes');
  note.placeholder = '여기에 메모하세요…';
  note.spellcheck = false;
  note.disabled = true;
  const status = document.createElement('div');
  status.className = 'status';
  status.setAttribute('role', 'status');
  status.setAttribute('aria-live', 'polite');
  container.append(note, status);
  shadow.append(style, container);
  document.documentElement.append(host);

  // The host is outside the app root, but restore it if the page removes it.
  new MutationObserver(() => {
    if (!host.isConnected && !document.getElementById(hostId)) {
      document.documentElement.append(host);
    }
  }).observe(document.documentElement, { childList: true });

  let composing = false;
  let initializing = true;
  let initialChange;
  let revision = 0;
  const writer = crypto.randomUUID();

  function resize() {
    note.style.height = '0px';
    note.style.height = `${note.scrollHeight}px`;
  }

  function applyRemote(value) {
    if (value === note.value) return;
    const start = note.selectionStart;
    const end = note.selectionEnd;
    note.value = value;
    note.setSelectionRange(Math.min(start, value.length), Math.min(end, value.length));
    resize();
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
  note.addEventListener('compositionend', () => { composing = false; resize(); save(); });
  note.addEventListener('input', () => { resize(); save(); });
  window.addEventListener('resize', resize);

  chrome.storage.local.get('note').then(({ note: value }) => {
    initializing = false;
    note.value = initialChange ?? (typeof value === 'string' ? value : (value?.text ?? ''));
    note.disabled = false;
    resize();
  }).catch(() => {
    status.textContent = '메모를 불러오지 못했습니다. 페이지를 새로고침하세요.';
  });
})();
