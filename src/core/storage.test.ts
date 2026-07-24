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
    expect(defaultState()).toEqual({ cards: [], selectedPack: null, stats: {} })
  })

  it('round-trips a saved state', () => {
    const state: PersistedState = {
      cards: [createCard('vscode:go-to-definition', 1000), createCard('vim:save', 2000)],
      selectedPack: 'vscode',
      stats: { 'vscode:go-to-definition': { hits: 3, total: 4 } },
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
    const state = { cards: [createCard('a', 0)], selectedPack: null, stats: {} }
    saveState(storage, state, 'other:key')
    expect(storage.getItem(STORAGE_KEY)).toBeNull()
    expect(loadState(storage, 'other:key')).toEqual(state)
  })

  it('migrates a v1 save by starting it with empty stats', () => {
    const cards = [createCard('vscode:quick-open', 500)]
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: 1, state: { cards, selectedPack: 'vscode' } }),
    )
    expect(loadState(storage)).toEqual({ cards, selectedPack: 'vscode', stats: {} })
  })

  it('discards a payload with corrupt stats', () => {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: SCHEMA_VERSION,
        state: { cards: [], selectedPack: null, stats: { a: { hits: 'nope', total: 1 } } },
      }),
    )
    expect(loadState(storage)).toEqual(defaultState())
  })

  it('falls back to default on malformed JSON', () => {
    storage.setItem(STORAGE_KEY, '{not valid json')
    expect(loadState(storage)).toEqual(defaultState())
  })

  it('discards a save from a newer schema version', () => {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({ version: SCHEMA_VERSION + 1, state: defaultState() }),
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
        state: { cards: [{ id: 'x', ease: 'nope' }], selectedPack: null, stats: {} },
      }),
    )
    expect(loadState(storage)).toEqual(defaultState())
  })

  it('discards a payload with a wrong-typed selectedPack', () => {
    storage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        version: SCHEMA_VERSION,
        state: { cards: [], selectedPack: 42, stats: {} },
      }),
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
    saveState(storage, { cards: [createCard('a', 0)], selectedPack: 'vscode', stats: {} })
    clearState(storage)
    expect(loadState(storage)).toEqual(defaultState())
  })
})
