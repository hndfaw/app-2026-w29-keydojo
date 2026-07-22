import { describe, it, expect, beforeEach } from 'vitest'
import {
  SCHEMA_VERSION,
  STORAGE_KEY,
  defaultState,
  loadState,
  saveState,
  clearState,
  type PersistedState,
} from './storage'
import { createCard } from './scheduler'

/** A minimal in-memory Storage stand-in, optionally rigged to throw. */
function memStorage(opts: { throwOnGet?: boolean; throwOnSet?: boolean } = {}): Storage {
  const map = new Map<string, string>()
  return {
    get length() {
      return map.size
    },
    clear: () => map.clear(),
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    getItem: (k: string) => {
      if (opts.throwOnGet) throw new Error('blocked')
      return map.has(k) ? map.get(k)! : null
    },
    setItem: (k: string, v: string) => {
      if (opts.throwOnSet) throw new Error('quota')
      map.set(k, v)
    },
    removeItem: (k: string) => {
      map.delete(k)
    },
  }
}

describe('storage', () => {
  let storage: Storage
  beforeEach(() => {
    storage = memStorage()
  })

  it('returns default state when nothing is stored', () => {
    expect(loadState(storage)).toEqual(defaultState())
    expect(defaultState()).toEqual({ cards: [], selectedPack: null })
  })

  it('round-trips a saved state', () => {
    const state: PersistedState = {
      cards: [createCard('vscode:go-to-definition', 1000), createCard('vim:save', 2000)],
      selectedPack: 'vscode',
    }
    expect(saveState(storage, state)).toBe(true)
    expect(loadState(storage)).toEqual(state)
  })

  it('writes an envelope carrying the current schema version', () => {
    saveState(storage, defaultState())
    const raw = JSON.parse(storage.getItem(STORAGE_KEY)!)
    expect(raw.version).toBe(SCHEMA_VERSION)
    expect(raw.state).toEqual(defaultState())
  })

  it('honors a custom key', () => {
    const state = { cards: [createCard('a', 0)], selectedPack: null }
    saveState(storage, state, 'other:key')
    expect(storage.getItem(STORAGE_KEY)).toBeNull()
    expect(loadState(storage, 'other:key')).toEqual(state)
  })

  it('falls back to default on malformed JSON', () => {
    storage.setItem(STORAGE_KEY, '{not valid json')
    expect(loadState(storage)).toEqual(defaultState())
  })

  it('discards a save from a newer schema version', () => {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: SCHEMA_VERSION + 1, state: { cards: [], selectedPack: null } }),
    )
    expect(loadState(storage)).toEqual(defaultState())
  })

  it('discards an envelope with no version', () => {
    storage.setItem(STORAGE_KEY, JSON.stringify({ state: { cards: [], selectedPack: null } }))
    expect(loadState(storage)).toEqual(defaultState())
  })

  it('discards a payload with a corrupt card', () => {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: SCHEMA_VERSION,
        state: { cards: [{ id: 'x', ease: 'nope' }], selectedPack: null },
      }),
    )
    expect(loadState(storage)).toEqual(defaultState())
  })

  it('discards a payload with a wrong-typed selectedPack', () => {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: SCHEMA_VERSION, state: { cards: [], selectedPack: 42 } }),
    )
    expect(loadState(storage)).toEqual(defaultState())
  })

  it('survives storage that throws on read', () => {
    expect(loadState(memStorage({ throwOnGet: true }))).toEqual(defaultState())
  })

  it('reports a failed write instead of throwing', () => {
    expect(saveState(memStorage({ throwOnSet: true }), defaultState())).toBe(false)
  })

  it('clears stored state', () => {
    saveState(storage, { cards: [createCard('a', 0)], selectedPack: 'vscode' })
    clearState(storage)
    expect(loadState(storage)).toEqual(defaultState())
  })
})
