import { describe, expect, it } from 'vitest'
import type { Hand } from './hand'
import { createHandSteadier } from './steadyHand'

/** The hand of a frame, moved to the right by a share of the frame. */
const seen = (side: 'left' | 'right', x = 0): Hand => ({
  landmarks: Array.from({ length: 21 }, (_, i) => ({ x: 0.3 + x, y: 0.8 - 0.02 * i, z: 0 })),
  isLeft: side === 'left',
})

describe('createHandSteadier', () => {
  it('believes the first frame, so jewelry is put on right away', () => {
    expect(createHandSteadier()(seen('left'))?.isLeft).toBe(true)
    expect(createHandSteadier()(seen('right'))?.isLeft).toBe(false)
  })

  it('does not turn the jewelry around when single frames mix up the hands', () => {
    const steady = createHandSteadier()
    for (let i = 0; i < 5; i++) steady(seen('left'))
    const sides = [seen('right'), seen('left'), seen('right'), seen('right')].map(
      (hand) => steady(hand)?.isLeft
    )
    expect(sides).toEqual([true, true, true, true])
  })

  it('changes its mind within half a second when it really is the other hand', () => {
    const steady = createHandSteadier()
    for (let i = 0; i < 300; i++) steady(seen('left'))
    // 30 frames a second
    const sides = Array.from({ length: 15 }, () => steady(seen('right'))?.isLeft)
    expect(sides.at(-1)).toBe(false)
  })

  it('starts afresh once the hand is gone', () => {
    const steady = createHandSteadier()
    for (let i = 0; i < 300; i++) steady(seen('left'))
    expect(steady(null)).toBeNull()

    const next = steady(seen('right', 0.4))
    expect(next?.isLeft).toBe(false)
    // Not on its way from where the last hand was
    expect(next?.landmarks[0].x).toBeCloseTo(0.7)
  })

  it('steadies the jitter of a hand held still', () => {
    const steady = createHandSteadier()
    steady(seen('left'))
    const { x } = steady(seen('left', 0.002))!.landmarks[0]
    expect(x).toBeGreaterThan(0.3)
    expect(x).toBeLessThan(0.3015)
  })
})
