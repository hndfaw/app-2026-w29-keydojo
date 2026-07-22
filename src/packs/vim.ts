import type { Pack } from '../core/pack'

/**
 * Vim normal-mode shortcut pack.
 *
 * Vim is modal and many of its commands are multi-key sequences (`dd`, `gg`,
 * `yy`). The drill captures a single chord, so this pack covers the single-key
 * normal-mode commands — motions, mode switches, and one-key edits — which is
 * where most of the muscle memory lives anyway.
 *
 * Keys are spelled as `KeyboardEvent.key` reports them. A capital Vim command
 * is physically Shift + the letter, so it's written `Shift+A`, `Shift+G`, etc.;
 * shifted symbols likewise carry their `Shift` modifier (`$` is `Shift+$`).
 * That's exactly what `useKeyCapture` produces, so these grade directly.
 */
export const vimPack: Pack = {
  id: 'vim',
  name: 'Vim',
  description: 'Single-key Vim normal-mode commands: motions, mode switches, and quick edits.',
  shortcuts: [
    { id: 'insert', action: 'Enter insert mode before the cursor', chord: 'i' },
    { id: 'append', action: 'Enter insert mode after the cursor', chord: 'a' },
    { id: 'append-line-end', action: 'Insert at the end of the line', chord: 'Shift+A' },
    { id: 'open-below', action: 'Open a new line below and insert', chord: 'o' },
    { id: 'open-above', action: 'Open a new line above and insert', chord: 'Shift+O' },
    { id: 'word-forward', action: 'Move forward one word', chord: 'w' },
    { id: 'word-back', action: 'Move back one word', chord: 'b' },
    { id: 'end-of-word', action: 'Move to the end of the word', chord: 'e' },
    { id: 'line-start', action: 'Jump to the start of the line', chord: '0' },
    { id: 'line-end', action: 'Jump to the end of the line', chord: 'Shift+$', note: 'The $ key.' },
    { id: 'file-bottom', action: 'Jump to the bottom of the file', chord: 'Shift+G' },
    { id: 'delete-char', action: 'Delete the character under the cursor', chord: 'x' },
    { id: 'delete-to-line-end', action: 'Delete to the end of the line', chord: 'Shift+D' },
    { id: 'change-to-line-end', action: 'Change to the end of the line', chord: 'Shift+C' },
    { id: 'replace-char', action: 'Replace a single character', chord: 'r' },
    { id: 'undo', action: 'Undo the last change', chord: 'u' },
    { id: 'redo', action: 'Redo the last undone change', chord: 'Ctrl+R' },
    { id: 'paste-after', action: 'Paste after the cursor', chord: 'p' },
    { id: 'paste-before', action: 'Paste before the cursor', chord: 'Shift+P' },
    { id: 'search-forward', action: 'Search forward', chord: '/' },
    { id: 'next-match', action: 'Jump to the next search match', chord: 'n' },
    { id: 'prev-match', action: 'Jump to the previous search match', chord: 'Shift+N' },
    { id: 'visual', action: 'Enter visual mode', chord: 'v' },
    { id: 'visual-line', action: 'Enter visual-line mode', chord: 'Shift+V' },
    { id: 'join-lines', action: 'Join the current line with the next', chord: 'Shift+J' },
    { id: 'repeat', action: 'Repeat the last change', chord: '.' },
  ],
}
