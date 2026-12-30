import { describe, expect, it } from 'vitest'
import type { Landmark } from './jewelryTransform'
import { smoothLandmarks } from './smoothLandmarks'

// A hand 0.2 of the frame tall (wrist to middle knuckle), shifted sideways
const handAt = (x: number): Landmark[] =>
  Array.from({ length: 21 }, (_, i) => ({ x, y: i === 0 ? 0.7 : 0.5, z: 0 }))

const follow = (path: number[]) =>
  path.map(handAt).reduce<Landmark[][]>((shown, next) => {
    return [...shown, smoothLandmarks(shown.at(-1) ?? null, next)]
  }, [])

describe('smoothLandmarks', () => {
  it('steadies the jitter of a hand held still', () => {
    // The detector wobbles by 0.001 of the frame around 0.5
    const wobble = Array.from({ length: 40 }, (_, i) => 0.5 + (i % 2 ? 0.001 : -0.001))
    const xs = follow(wobble)
      .slice(20)
      .map(([wrist]) => wrist.x)
    expect(Math.max(...xs) - Math.min(...xs)).toBeLessThan(0.001)
  })

  it('does not trail behind a fast hand', () => {
    // A third of the frame per second at 30 frames per second, and faster
    const path = Array.from({ length: 30 }, (_, i) => 0.1 + i * 0.012)
    follow(path).forEach(([wrist], i) => expect(Math.abs(wrist.x - path[i])).toBeLessThan(0.0005))
  })

  it('starts exactly on a newly detected hand', () => {
    expect(smoothLandmarks(null, handAt(0.3))[0].x).toBe(0.3)
  })
})
