import type { Pack } from '../core/pack'

/**
 * VSCode default shortcut pack.
 *
 * Chords use `Mod` for the primary command key (Cmd on macOS, Ctrl elsewhere),
 * which covers the great majority of VSCode bindings since the mac and
 * Windows/Linux defaults differ only in that key. The handful that diverge
 * further carry explicit `chordMac` / `chordOther` overrides.
 *
 * Main keys are spelled as they arrive in `KeyboardEvent.key` (`/`, `` ` ``,
 * `ArrowUp`), so a captured keystroke grades against the pack directly. Only
 * single-chord shortcuts are included — the drill captures one chord at a time,
 * so multi-step sequences (VSCode's `Ctrl+K` prefixes) are deliberately left
 * out.
 *
 * Kept to a focused, high-value set — the shortcuts people actually reach for a
 * dozen times a day — rather than an exhaustive dump of the keymap.
 */
export const vscodePack: Pack = {
  id: 'vscode',
  name: 'VSCode',
  description: 'Everyday Visual Studio Code shortcuts for navigation, editing, and search.',
  shortcuts: [
    { id: 'command-palette', action: 'Open the Command Palette', chord: 'Mod+Shift+P' },
    { id: 'quick-open', action: 'Quick Open a file by name', chord: 'Mod+P' },
    { id: 'go-to-definition', action: 'Go to definition', chord: 'F12' },
    { id: 'peek-definition', action: 'Peek definition', chord: 'Alt+F12' },
    { id: 'go-to-line', action: 'Go to line', chord: 'Ctrl+G' },
    { id: 'find', action: 'Find in the current file', chord: 'Mod+F' },
    { id: 'replace', action: 'Replace in the current file', chord: 'Ctrl+H', chordMac: 'Mod+Alt+F' },
    { id: 'find-in-files', action: 'Search across all files', chord: 'Mod+Shift+F' },
    { id: 'toggle-sidebar', action: 'Toggle the sidebar', chord: 'Mod+B' },
    { id: 'toggle-terminal', action: 'Toggle the integrated terminal', chord: 'Mod+`' },
    { id: 'comment-line', action: 'Toggle line comment', chord: 'Mod+/' },
    { id: 'rename-symbol', action: 'Rename a symbol', chord: 'F2' },
    { id: 'format-document', action: 'Format the document', chord: 'Shift+Alt+F' },
    { id: 'add-cursor-next-match', action: 'Add a cursor at the next match of the selection', chord: 'Mod+D' },
    { id: 'move-line-up', action: 'Move the current line up', chord: 'Alt+ArrowUp' },
    { id: 'move-line-down', action: 'Move the current line down', chord: 'Alt+ArrowDown' },
    { id: 'copy-line-down', action: 'Copy the current line down', chord: 'Shift+Alt+ArrowDown' },
    { id: 'delete-line', action: 'Delete the current line', chord: 'Mod+Shift+K' },
    { id: 'save', action: 'Save the file', chord: 'Mod+S' },
    { id: 'close-editor', action: 'Close the current editor', chord: 'Mod+W' },
  ],
}
