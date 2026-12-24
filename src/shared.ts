export const CHATGPT_ORIGIN = 'https://chatgpt.com';
export const NOTE_PAGE = 'note.html';
export const FOCUS_NOTE = 'quick-notes-focus';
export const RESTORE_FOCUS = 'quick-notes-restore';
export const SET_COLLAPSED = 'quick-notes-set-collapsed';

export function isFocusShortcut(e: KeyboardEvent): boolean {
  return e.altKey && !e.ctrlKey && !e.metaKey && !e.shiftKey &&
    e.code === 'KeyN' && e.key.toLowerCase() === 'n' && !e.getModifierState('AltGraph');
}

export function shouldIgnoreShortcut(e: KeyboardEvent, composing: boolean): boolean {
  return e.repeat || e.isComposing || composing;
}
