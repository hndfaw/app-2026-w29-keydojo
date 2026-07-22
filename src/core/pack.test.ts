import { describe, it, expect } from 'vitest'
import {
  cardId,
  parseCardId,
  chordFor,
  expectedChord,
  validatePack,
  type Pack,
  type Shortcut,
} from './pack'
import { vscodePack } from '../packs/vscode'

const shortcut = (over: Partial<Shortcut> = {}): Shortcut => ({
  id: 'save',
  action: 'Save the file',
  chord: 'Mod+S',
  ...over,
})

const pack = (over: Partial<Pack> = {}): Pack => ({
  id: 'demo',
  name: 'Demo',
  description: 'A demo pack',
  shortcuts: [shortcut()],
  ...over,
})

describe('cardId / parseCardId', () => {
  it('namespaces a shortcut under its pack', () => {
    expect(cardId(pack(), shortcut())).toBe('demo:save')
  })

  it('round-trips through parseCardId', () => {
    expect(parseCardId('vscode:go-to-definition')).toEqual({
      packId: 'vscode',
      shortcutId: 'go-to-definition',
    })
  })

  it('rejects malformed card ids', () => {
    expect(parseCardId('nocolon')).toBeNull()
    expect(parseCardId(':leading')).toBeNull()
    expect(parseCardId('trailing:')).toBeNull()
  })
})

describe('chordFor / expectedChord', () => {
  it('uses the default chord when there is no override', () => {
    const s = shortcut({ chord: 'Mod+S' })
    expect(chordFor(s, 'mac')).toBe('Mod+S')
    expect(chordFor(s, 'other')).toBe('Mod+S')
  })

  it('applies platform overrides', () => {
    const s = shortcut({ chord: 'Ctrl+H', chordMac: 'Mod+Alt+F' })
    expect(chordFor(s, 'mac')).toBe('Mod+Alt+F')
    expect(chordFor(s, 'other')).toBe('Ctrl+H')
  })

  it('resolves Mod per platform when normalizing', () => {
    const s = shortcut({ chord: 'Mod+S' })
    expect(expectedChord(s, 'mac')).toBe('Meta+S')
    expect(expectedChord(s, 'other')).toBe('Ctrl+S')
  })
})

describe('validatePack', () => {
  it('accepts a well-formed pack', () => {
    expect(validatePack(pack())).toEqual([])
  })

  it('flags a duplicate shortcut id', () => {
    const p = pack({ shortcuts: [shortcut(), shortcut()] })
    expect(validatePack(p).some((e) => e.includes('duplicate'))).toBe(true)
  })

  it('flags an empty pack', () => {
    const p = pack({ shortcuts: [] })
    expect(validatePack(p).some((e) => e.includes('no shortcuts'))).toBe(true)
  })

  it('flags a colon in ids', () => {
    expect(validatePack(pack({ id: 'a:b' })).some((e) => e.includes("must not contain ':'"))).toBe(
      true,
    )
    const p = pack({ shortcuts: [shortcut({ id: 'a:b' })] })
    expect(validatePack(p).some((e) => e.includes("must not contain ':'"))).toBe(true)
  })

  it('flags a missing action prompt', () => {
    const p = pack({ shortcuts: [shortcut({ action: '' })] })
    expect(validatePack(p).some((e) => e.includes('no action'))).toBe(true)
  })

  it('flags an unparseable chord', () => {
    const p = pack({ shortcuts: [shortcut({ chord: 'Ctrl+' })] })
    expect(validatePack(p).some((e) => e.includes('invalid'))).toBe(true)
  })
})

describe('vscode pack data', () => {
  it('is well-formed', () => {
    expect(validatePack(vscodePack)).toEqual([])
  })

  it('has a meaningful number of shortcuts', () => {
    expect(vscodePack.shortcuts.length).toBeGreaterThanOrEqual(15)
  })

  it('every shortcut grades to a canonical chord on both platforms', () => {
    for (const s of vscodePack.shortcuts) {
      expect(expectedChord(s, 'mac')).toBeTruthy()
      expect(expectedChord(s, 'other')).toBeTruthy()
    }
  })
})
