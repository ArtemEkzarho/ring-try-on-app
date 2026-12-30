import { describe, expect, it } from 'vitest'
import { getRingTransform, type Landmark } from './ringTransform'

const STAGE = { width: 1600, height: 900 }

/** A hand where only the joints that matter for the ring are placed. */
function hand(joints: Record<number, [number, number, number?]>): Landmark[] {
  return Array.from({ length: 21 }, (_, i) => {
    const [x, y, z = 0] = joints[i] ?? [0.5, 0.5]
    return { x, y, z }
  })
}

// Middle finger pointing straight up, on the vertical centre line of the frame
const FINGER_UP = hand({ 5: [0.45, 0.5], 9: [0.5, 0.5], 10: [0.5, 0.3], 13: [0.55, 0.5] })

describe('getRingTransform', () => {
  it('points the ring axis along the finger as seen on screen', () => {
    const { direction } = getRingTransform(FINGER_UP, STAGE)
    expect(direction.x).toBeCloseTo(0)
    expect(direction.y).toBeCloseTo(1)
  })

  it('accounts for the frame aspect ratio when the finger is diagonal', () => {
    // 160px right and 160px up on a 1600x900 stage is exactly 45 degrees
    const diagonal = hand({ 9: [0.5, 0.5], 10: [0.6, 0.5 - 160 / 900] })
    const { direction } = getRingTransform(diagonal, STAGE)
    expect(direction.x).toBeCloseTo(Math.SQRT1_2)
    expect(direction.y).toBeCloseTo(Math.SQRT1_2)
  })

  it('places the ring on the finger in stage units, not in a fixed -1..1 square', () => {
    // MCP at x=0.75 of 1600 is 400 right of centre
    const right = hand({ 9: [0.75, 0.5], 10: [0.75, 0.25] })
    const { position } = getRingTransform(right, STAGE)
    expect(position.x).toBeCloseTo(400)
    expect(position.y).toBeCloseTo(90)
  })

  it('doubles the ring size when the hand appears twice as large', () => {
    const closer = hand({ 5: [0.4, 0.5], 9: [0.5, 0.5], 10: [0.5, 0.1], 13: [0.6, 0.5] })
    const far = getRingTransform(FINGER_UP, STAGE).fingerWidth
    expect(getRingTransform(closer, STAGE).fingerWidth / far).toBeCloseTo(2)
  })
})
