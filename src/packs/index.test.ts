import { describe, it, expect } from 'vitest'
import {
  ALL_PACKS,
  DEFAULT_PACK_ID,
  getPack,
  isKnownPack,
  resolvePack,
  resolvePackId,
  packSummaries,
  selectedShortcuts,
} from './index'
import { validatePack } from '../core/pack'

describe('pack registry', () => {
  it('ships at least the VSCode and Vim packs', () => {
    const ids = ALL_PACKS.map((p) => p.id)
    expect(ids).toContain('vscode')
    expect(ids).toContain('vim')
  })

  it('every registered pack is well-formed', () => {
    for (const pack of ALL_PACKS) {
      expect(validatePack(pack)).toEqual([])
    }
  })

  it('has globally-unique pack ids', () => {
    const ids = ALL_PACKS.map((p) => p.id)
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('the default pack id resolves to a real pack', () => {
    expect(getPack(DEFAULT_PACK_ID)).toBeDefined()
  })
})

describe('getPack / isKnownPack', () => {
  it('finds a known pack', () => {
    expect(getPack('vim')?.name).toBe('Vim')
    expect(isKnownPack('vim')).toBe(true)
  })

  it('reports unknown or nullish ids', () => {
    expect(getPack('nope')).toBeUndefined()
    expect(isKnownPack('nope')).toBe(false)
    expect(isKnownPack(null)).toBe(false)
    expect(isKnownPack(undefined)).toBe(false)
  })
})

describe('resolvePack / resolvePackId', () => {
  it('returns the selected pack when valid', () => {
    expect(resolvePack('vim').id).toBe('vim')
    expect(resolvePackId('vim')).toBe('vim')
  })

  it('falls back to the default for null, undefined, or unknown ids', () => {
    expect(resolvePack(null).id).toBe(DEFAULT_PACK_ID)
    expect(resolvePack(undefined).id).toBe(DEFAULT_PACK_ID)
    expect(resolvePack('deleted-pack').id).toBe(DEFAULT_PACK_ID)
    expect(resolvePackId('deleted-pack')).toBe(DEFAULT_PACK_ID)
  })
})

describe('packSummaries', () => {
  it('summarizes every pack with an accurate count', () => {
    const summaries = packSummaries()
    expect(summaries.length).toBe(ALL_PACKS.length)
    for (const s of summaries) {
      const pack = getPack(s.id)!
      expect(s.count).toBe(pack.shortcuts.length)
      expect(s.name).toBe(pack.name)
    }
  })
})

describe('selectedShortcuts', () => {
  it('tags each shortcut with its namespaced card id', () => {
    const rows = selectedShortcuts('vim')
    expect(rows.length).toBe(getPack('vim')!.shortcuts.length)
    expect(rows[0].cardId).toBe(`vim:${rows[0].shortcut.id}`)
  })

  it('falls back to the default pack for an unknown selection', () => {
    const rows = selectedShortcuts('nope')
    expect(rows[0].cardId.startsWith(`${DEFAULT_PACK_ID}:`)).toBe(true)
  })
})
