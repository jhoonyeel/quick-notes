const note = document.querySelector('#note');
const status = document.querySelector('#status');
let editing = false;
let deferredRemote;
let revision = 0;
let initializing = true;
let initialChange;
const writer = crypto.randomUUID();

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
  if (initializing) { initialChange = value; return; }
  if (editing) deferredRemote = value;
  else applyRemote(value);
});

async function save() {
  const current = ++revision;
  const value = note.value;
  try {
    await chrome.storage.local.set({ note: { text: value, writer } });
    if (current === revision) status.textContent = '';
  } catch {
    if (current === revision) status.textContent = '저장하지 못했습니다. 내용을 복사한 뒤 다시 시도하세요.';
  }
}

note.addEventListener('compositionstart', () => { editing = true; });
note.addEventListener('compositionend', () => {
  editing = false;
  // The completed local composition takes precedence over changes received during it.
  deferredRemote = undefined;
  save();
});
note.addEventListener('input', () => { save(); });

chrome.storage.local.get('note').then(({ note: value }) => {
  // A change event may have arrived while the initial read was pending.
  initializing = false;
  note.value = initialChange ?? (typeof value === 'string' ? value : (value?.text ?? '')); 
  note.disabled = false;
  note.focus();
}).catch(() => {
  status.textContent = '메모를 불러오지 못했습니다. 패널을 다시 열어 주세요.';
});
