import { describe, expect, it } from 'vitest'
import { measureLight, mixLight, NEUTRAL_LIGHT } from './light'

const SIZE = 10

type Color = [number, number, number]

/** A square picture; `paint` gives the color at a point, 0..1 from the top left corner */
const picture = (paint: (x: number, y: number) => Color) => {
  const data = new Uint8ClampedArray(SIZE * SIZE * 4)
  for (let i = 0; i < SIZE * SIZE; i++) {
    data.set([...paint((i % SIZE) / SIZE, Math.floor(i / SIZE) / SIZE), 255], i * 4)
  }
  return { data, width: SIZE, height: SIZE }
}

const LIGHT_GREY: Color = [200, 200, 200]
const SKIN: Color = [224, 172, 140]
// Fingers up, so the arm goes down from the wrist
const hand = Array.from({ length: 21 }, (_, i) => ({ x: 0.2 + 0.03 * i, y: 0.2 + 0.03 * i, z: 0 }))
hand[0] = { x: 0.5, y: 0.8, z: 0 }
hand[9] = { x: 0.5, y: 0.5, z: 0 }

describe('measureLight', () => {
  it('tells a bright room from a dim one', () => {
    const bright = measureLight(
      picture(() => LIGHT_GREY),
      null
    )
    const dim = measureLight(
      picture(() => [60, 60, 60]),
      null
    )
    expect(bright.brightness).toBeGreaterThan(dim.brightness * 5)
  })

  it('is not fooled by a small lamp in a dark room', () => {
    const lamp = measureLight(
      picture((x, y) => (x < 0.2 && y < 0.2 ? [255, 255, 255] : [40, 40, 40])),
      null
    )
    expect(lamp.brightness).toBeLessThan(0.05)
  })

  it('is not fooled by dark things in a bright room', () => {
    const darkClothes = measureLight(
      picture((x) => (x < 0.7 ? [20, 20, 20] : LIGHT_GREY)),
      null
    )
    expect(darkClothes.brightness).toBeGreaterThan(0.5)
  })

  it('sees no tint in grey surroundings', () => {
    for (const channel of measureLight(
      picture(() => LIGHT_GREY),
      null
    ).tint) {
      expect(channel).toBeCloseTo(1)
    }
  })

  it('finds warm and cold light', () => {
    const [warmRed, , warmBlue] = measureLight(
      picture(() => [230, 200, 150]),
      null
    ).tint
    expect(warmRed).toBeGreaterThan(1.05)
    expect(warmBlue).toBeLessThan(0.9)

    const [coldRed, , coldBlue] = measureLight(
      picture(() => [160, 190, 230]),
      null
    ).tint
    expect(coldRed).toBeLessThan(0.95)
    expect(coldBlue).toBeGreaterThan(1.05)
  })

  it('does not mistake the skin of the hand and arm for warm light', () => {
    const isHand = (x: number, y: number) => x >= 0.2 && x <= 0.8 && y >= 0.2
    const { tint } = measureLight(
      picture((x, y) => (isHand(x, y) ? SKIN : LIGHT_GREY)),
      hand
    )
    for (const channel of tint) expect(channel).toBeCloseTo(1, 1)
  })

  it('does not mistake a colorful wall for colored light', () => {
    const { tint } = measureLight(
      picture((x) => (x < 0.5 ? [200, 20, 20] : LIGHT_GREY)),
      null
    )
    for (const channel of tint) expect(Math.abs(channel - 1)).toBeLessThan(0.1)
  })

  it('keeps the light neutral when there is nothing to judge by', () => {
    expect(
      measureLight(
        picture(() => [0, 0, 0]),
        null
      ).tint
    ).toEqual([1, 1, 1])
    expect(
      measureLight(
        picture(() => [255, 255, 255]),
        null
      ).tint
    ).toEqual([1, 1, 1])
  })
})

describe('mixLight', () => {
  it('moves part of the way to the new light', () => {
    const next = { brightness: NEUTRAL_LIGHT.brightness + 0.2, tint: [1.2, 1, 0.8] as Color }
    const mixed = mixLight(NEUTRAL_LIGHT, next, 0.5)
    expect(mixed.brightness).toBeCloseTo(NEUTRAL_LIGHT.brightness + 0.1)
    expect(mixed.tint[0]).toBeCloseTo(1.1)
    expect(mixed.tint[2]).toBeCloseTo(0.9)
  })
})
