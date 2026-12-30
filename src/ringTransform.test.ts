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
    const { direction } = getRingTransform(FINGER_UP, STAGE, { finger: 'middle', position: 0.4 })
    expect(direction.x).toBeCloseTo(0)
    expect(direction.y).toBeCloseTo(1)
  })

  it('accounts for the frame aspect ratio when the finger is diagonal', () => {
    // 160px right and 160px up on a 1600x900 stage is exactly 45 degrees
    const diagonal = hand({ 9: [0.5, 0.5], 10: [0.6, 0.5 - 160 / 900] })
    const { direction } = getRingTransform(diagonal, STAGE, { finger: 'middle', position: 0.4 })
    expect(direction.x).toBeCloseTo(Math.SQRT1_2)
    expect(direction.y).toBeCloseTo(Math.SQRT1_2)
  })

  it('places the ring on the finger in stage units, not in a fixed -1..1 square', () => {
    // MCP at x=0.75 of 1600 is 400 right of centre
    const right = hand({ 9: [0.75, 0.5], 10: [0.75, 0.25] })
    const { position } = getRingTransform(right, STAGE, { finger: 'middle', position: 0.4 })
    expect(position.x).toBeCloseTo(400)
    expect(position.y).toBeCloseTo(90)
  })

  it('doubles the ring size when the hand appears twice as large', () => {
    const closer = hand({ 5: [0.4, 0.5], 9: [0.5, 0.5], 10: [0.5, 0.1], 13: [0.6, 0.5] })
    const far = getRingTransform(FINGER_UP, STAGE, { finger: 'middle', position: 0.4 }).fingerWidth
    expect(
      getRingTransform(closer, STAGE, { finger: 'middle', position: 0.4 }).fingerWidth / far
    ).toBeCloseTo(2)
  })

  it.each([
    // Each finger lies on its own column; the ring must land on the chosen one
    { finger: 'thumb', x: -640 },
    { finger: 'index', x: -320 },
    { finger: 'middle', x: 0 },
    { finger: 'ring', x: 320 },
    { finger: 'pinky', x: 640 },
  ] as const)('puts the ring on the $finger finger when it is chosen', ({ finger, x }) => {
    const spread = hand({
      ...{ 2: [0.1, 0.5], 3: [0.1, 0.3] },
      ...{ 5: [0.3, 0.5], 6: [0.3, 0.3] },
      ...{ 9: [0.5, 0.5], 10: [0.5, 0.3] },
      ...{ 13: [0.7, 0.5], 14: [0.7, 0.3] },
      ...{ 17: [0.9, 0.5], 18: [0.9, 0.3] },
    })
    const { position, direction } = getRingTransform(spread, STAGE, { finger, position: 0.4 })
    expect(position.x).toBeCloseTo(x)
    expect(direction.y).toBeCloseTo(1)
  })

  it('makes the ring smaller on the pinky than on the middle finger', () => {
    const pinky = getRingTransform(FINGER_UP, STAGE, { finger: 'pinky', position: 0.4 }).fingerWidth
    expect(pinky).toBeLessThan(
      getRingTransform(FINGER_UP, STAGE, { finger: 'middle', position: 0.4 }).fingerWidth
    )
  })

  it.each([
    // The bone runs from the frame centre to 180 above it
    { position: 0, y: 0 },
    { position: 0.5, y: 90 },
    { position: 1, y: 180 },
  ])('slides the ring along the bone: $position', ({ position, y }) => {
    const ring = getRingTransform(FINGER_UP, STAGE, { finger: 'middle', position })
    expect(ring.position.y).toBeCloseTo(y)
  })

  it('keeps rings of overlapping fingers in depth order', () => {
    // Hand seen from the side: the index finger is closer to the camera (smaller z)
    const side = hand({ 5: [0.5, 0.5, -0.1], 6: [0.5, 0.3, -0.1], 9: [0.5, 0.5], 10: [0.5, 0.3] })
    const index = getRingTransform(side, STAGE, { finger: 'index', position: 0.4 })
    const middle = getRingTransform(side, STAGE, { finger: 'middle', position: 0.4 })
    expect(index.position.z).toBeGreaterThan(middle.position.z)
  })
})
