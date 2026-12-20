const note = document.querySelector('textarea');
const status = document.querySelector('#status');
const controls = document.querySelector('.controls');
const widthButton = document.querySelector('#width');
const heightButton = document.querySelector('#height');
const parentOrigin = 'https://chatgpt.com';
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
  const widthLabel = widthExpanded ? '가로 크기 줄이기' : '가로 크기 늘리기';
  const heightLabel = heightExpanded ? '세로 크기 줄이기' : '세로 크기 늘리기';
  widthButton.title = widthLabel;
  widthButton.setAttribute('aria-label', widthLabel);
  widthButton.setAttribute('aria-pressed', String(widthExpanded));
  heightButton.title = heightLabel;
  heightButton.setAttribute('aria-label', heightLabel);
  heightButton.setAttribute('aria-pressed', String(heightExpanded));
}
controls.addEventListener('mousedown', event => event.preventDefault());
widthButton.addEventListener('click', () => {
  widthChanged = true;
  widthExpanded = !widthExpanded;
  renderSizes();
  chrome.storage.local.set({ widthExpanded }).catch(() => { status.textContent = '크기 설정을 저장하지 못했습니다.'; });
});
heightButton.addEventListener('click', () => {
  heightChanged = true;
  heightExpanded = !heightExpanded;
  renderSizes();
  chrome.storage.local.set({ heightExpanded }).catch(() => { status.textContent = '크기 설정을 저장하지 못했습니다.'; });
});
renderSizes();
chrome.storage.local.get(['widthExpanded', 'heightExpanded']).then(settings => {
  if (!widthChanged) widthExpanded = settings.widthExpanded !== false;
  if (!heightChanged) heightExpanded = settings.heightExpanded === true;
  renderSizes();
}).catch(() => { status.textContent = '크기 설정을 불러오지 못했습니다.'; });
chrome.storage.onChanged.addListener((changes, area) => {
  if (area !== 'local') return;
  if (changes.widthExpanded) widthExpanded = changes.widthExpanded.newValue !== false;
  if (changes.heightExpanded) heightExpanded = changes.heightExpanded.newValue === true;
  if (changes.widthExpanded || changes.heightExpanded) renderSizes();
  if (!changes.note) return;
  const record = changes.note.newValue;
  if (record?.writer === writer) return;
  const value = typeof record === 'string' ? record : (record?.text ?? '');
  if (initializing) initialChange = value;
  else if (!composing && value !== note.value) {
    const start = note.selectionStart;
    const end = note.selectionEnd;
    note.value = value;
    note.setSelectionRange(Math.min(start, value.length), Math.min(end, value.length));
  }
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
}).catch(() => { status.textContent = '메모를 불러오지 못했습니다. 페이지를 새로고침하세요.'; });

window.addEventListener('message', event => {
  if (event.source !== window.parent || event.origin !== parentOrigin || event.data?.type !== 'quick-notes-focus' || note.disabled) return;
  note.focus({ preventScroll: true });
  note.setSelectionRange(note.value.length, note.value.length);
  note.scrollTop = note.scrollHeight;
});
document.addEventListener('keydown', event => {
  if (event.repeat || event.isComposing || composing) return;
  const shortcut = event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey &&
    event.code === 'KeyN' && event.key.toLowerCase() === 'n' && !event.getModifierState('AltGraph');
  if (!shortcut && !(event.key === 'Escape' && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey)) return;
  event.preventDefault();
  window.parent.postMessage({ type: 'quick-notes-restore' }, parentOrigin);
});
