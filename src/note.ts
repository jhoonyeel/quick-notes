import { CHATGPT_ORIGIN, FOCUS_NOTE, RESTORE_FOCUS, SET_COLLAPSED, isFocusShortcut, shouldIgnoreShortcut } from './shared';

const note = document.querySelector<HTMLTextAreaElement>('textarea')!;
const status = document.querySelector<HTMLElement>('#status')!;
const controls = document.querySelector<HTMLElement>('.controls')!;
const collapseButton = document.querySelector<HTMLButtonElement>('#collapse')!;
const widthButton = document.querySelector<HTMLButtonElement>('#width')!;
const heightButton = document.querySelector<HTMLButtonElement>('#height')!;
let collapsed = false;
let composing = false;
let initializing = true;
let initialChange: string | undefined;
let revision = 0;
const writer = crypto.randomUUID();
let widthExpanded = true;
let heightExpanded = false;
let widthChanged = false;
let heightChanged = false;

type NoteRecord = { text: string; writer?: string };

function isNoteRecord(value: unknown): value is NoteRecord {
  return typeof value === 'object' && value !== null &&
    'text' in value && typeof value.text === 'string';
}

function readNote(value: unknown): string {
  if (typeof value === 'string') return value;
  return isNoteRecord(value) ? value.text : '';
}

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
function setCollapsed(value: boolean) {
  collapsed = value;
  document.body.classList.toggle('collapsed', collapsed);
  const label = collapsed ? '메모 펼치기' : '메모 접기';
  collapseButton.setAttribute('aria-label', label);
  collapseButton.title = label;
  collapseButton.textContent = collapsed ? '✎' : '−';
  window.parent.postMessage({ type: SET_COLLAPSED, collapsed }, CHATGPT_ORIGIN);
}

function focusNote() {
  if (note.disabled) return;
  if (collapsed) setCollapsed(false);
  note.focus({ preventScroll: true });
  note.setSelectionRange(note.value.length, note.value.length);
  note.scrollTop = note.scrollHeight;
}

collapseButton.addEventListener('click', () => {
  if (collapsed) focusNote();
  else {
    setCollapsed(true);
    collapseButton.focus({ preventScroll: true });
  }
});
controls.addEventListener('mousedown', e => e.preventDefault());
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
  if (isNoteRecord(record) && record.writer === writer) return;
  const value = readNote(record);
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
  note.value = initialChange ?? readNote(value);
  note.disabled = false;
}).catch(() => { status.textContent = '메모를 불러오지 못했습니다. 페이지를 새로고침하세요.'; });

window.addEventListener('message', e => {
  if (e.source !== window.parent || e.origin !== CHATGPT_ORIGIN || e.data?.type !== FOCUS_NOTE || note.disabled) return;
  focusNote();
});
document.addEventListener('keydown', e => {
  if (shouldIgnoreShortcut(e, composing)) return;
  if (!isFocusShortcut(e)) return;
  e.preventDefault();
  if (collapsed) focusNote();
  else window.parent.postMessage({ type: RESTORE_FOCUS }, CHATGPT_ORIGIN);
});
