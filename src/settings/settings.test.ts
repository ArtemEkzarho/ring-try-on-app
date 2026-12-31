import { describe, expect, it } from 'vitest'
import { createPlacement } from '../jewelry/placement'
import { DEFAULT_SETTINGS, readSettings, writeSettings, type Settings } from './settings'

const change = (settings: Partial<Settings>): Settings => ({ ...DEFAULT_SETTINGS, ...settings })

describe('settings in the link', () => {
  it('starts with a silver ring when the link has no settings', () => {
    expect(readSettings('')).toEqual({
      language: 'uk',
      placements: [{ spot: 'ring', metal: 'silver', position: 0.1, isFlipped: false, turn: 0 }],
      isJewelryVisible: true,
      arePointsVisible: false,
      isPanelVisible: true,
      camera: 'environment',
    })
  })

  it('keeps the link clean while nothing was changed', () => {
    expect(writeSettings('', DEFAULT_SETTINGS)).toBe('')
  })

  it('writes every setting in a readable form', () => {
    const settings = change({
      language: 'en',
      placements: [
        { spot: 'index', metal: 'gold', position: 0.525, isFlipped: true, turn: -90 },
        { spot: 'wrist', metal: 'rose', position: 0, isFlipped: false, turn: 0 },
      ],
      isJewelryVisible: false,
      arePointsVisible: true,
      isPanelVisible: false,
      camera: 'user',
    })

    const link =
      '?wear=index-52.5-flipped-270deg-gold_wrist-0-rose&jewelry=hidden&points=shown&panel=hidden&camera=front&lang=en'
    expect(writeSettings('', settings)).toBe(link)
    expect(readSettings(link)).toEqual(settings)
  })

  it('restores every slider position exactly', () => {
    for (let step = 0; step <= 200; step++) {
      const position = Number((step * 0.005).toFixed(3))
      const settings = change({
        placements: [{ spot: 'pinky', metal: 'silver', position, isFlipped: false, turn: 0 }],
      })
      expect(readSettings(writeSettings('', settings))).toEqual(settings)
    }
  })

  it('restores every turn', () => {
    for (let turn = -175; turn <= 180; turn += 5) {
      const settings = change({ placements: [{ ...createPlacement('thumb'), turn }] })
      expect(readSettings(writeSettings('', settings))).toEqual(settings)
    }
  })

  it('writes both ends of the turn the same, as they look the same', () => {
    const write = (turn: number) =>
      writeSettings('', change({ placements: [{ ...createPlacement('thumb'), turn }] }))
    expect(write(-180)).toBe('?wear=thumb-10-180deg')
    expect(write(180)).toBe(write(-180))
  })

  it('remembers that all jewelry was taken off', () => {
    expect(writeSettings('', change({ placements: [] }))).toBe('?wear=none')
    expect(readSettings('?wear=none').placements).toEqual([])
  })

  it('removes a setting that is back to its default', () => {
    expect(writeSettings('?lang=en&points=shown', DEFAULT_SETTINGS)).toBe('')
  })

  it('leaves parameters of others alone', () => {
    expect(writeSettings('?utm_source=mail&lang=en', DEFAULT_SETTINGS)).toBe('?utm_source=mail')
  })

  it('uses defaults in place of values it does not know', () => {
    expect(
      readSettings('?wear=toe-10_nose&metal=wood&jewelry=1&points=&panel=0&camera=side&lang=fr')
    ).toEqual(DEFAULT_SETTINGS)
  })

  it('opens links from when all pieces had the same metal', () => {
    const { placements } = readSettings('?wear=ring-10_wrist-0-rose&metal=gold')
    expect(placements.map(({ metal }) => metal)).toEqual(['gold', 'rose'])
    expect(readSettings('?metal=gold').placements).toEqual([
      { spot: 'ring', metal: 'gold', position: 0.1, isFlipped: false, turn: 0 },
    ])
    expect(writeSettings('?metal=gold', readSettings('?metal=gold'))).toBe('?wear=ring-10-gold')
  })

  it('repairs broken pieces instead of dropping the whole link', () => {
    expect(readSettings('?wear=thumb-900_index-abc-xdeg_middle_toe-5_thumb-20').placements).toEqual(
      [
        { spot: 'thumb', metal: 'silver', position: 1, isFlipped: false, turn: 0 },
        { spot: 'index', metal: 'silver', position: 0.1, isFlipped: false, turn: 0 },
        { spot: 'middle', metal: 'silver', position: 0.1, isFlipped: false, turn: 0 },
      ]
    )
  })
})
