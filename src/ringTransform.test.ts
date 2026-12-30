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
    const { direction } = getRingTransform(FINGER_UP, STAGE, { finger: 'middle', position: 0.1 })
    expect(direction.x).toBeCloseTo(0)
    expect(direction.y).toBeCloseTo(1)
  })

  it('accounts for the frame aspect ratio when the finger is diagonal', () => {
    // 160px right and 160px up on a 1600x900 stage is exactly 45 degrees
    const diagonal = hand({ 9: [0.5, 0.5], 10: [0.6, 0.5 - 160 / 900] })
    const { direction } = getRingTransform(diagonal, STAGE, { finger: 'middle', position: 0.1 })
    expect(direction.x).toBeCloseTo(Math.SQRT1_2)
    expect(direction.y).toBeCloseTo(Math.SQRT1_2)
  })

  it('places the ring on the finger in stage units, not in a fixed -1..1 square', () => {
    // MCP at x=0.75 of 1600 is 400 right of centre
    const right = hand({ 9: [0.75, 0.5], 10: [0.75, 0.25] })
    const { position } = getRingTransform(right, STAGE, { finger: 'middle', position: 0.1 })
    expect(position.x).toBeCloseTo(400)
    // The bone spans 0 to 225 above the centre
    expect(position.y).toBeGreaterThan(0)
    expect(position.y).toBeLessThan(225)
  })

  it('doubles the ring size when the hand appears twice as large', () => {
    const closer = hand({ 5: [0.4, 0.5], 9: [0.5, 0.5], 10: [0.5, 0.1], 13: [0.6, 0.5] })
    const far = getRingTransform(FINGER_UP, STAGE, { finger: 'middle', position: 0.1 }).fingerWidth
    expect(
      getRingTransform(closer, STAGE, { finger: 'middle', position: 0.1 }).fingerWidth / far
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
    const { position, direction } = getRingTransform(spread, STAGE, { finger, position: 0.1 })
    expect(position.x).toBeCloseTo(x)
    expect(direction.y).toBeCloseTo(1)
  })

  it('makes the ring smaller on the pinky than on the middle finger', () => {
    const pinky = getRingTransform(FINGER_UP, STAGE, { finger: 'pinky', position: 0.1 }).fingerWidth
    expect(pinky).toBeLessThan(
      getRingTransform(FINGER_UP, STAGE, { finger: 'middle', position: 0.1 }).fingerWidth
    )
  })

  describe('sliding along the whole finger', () => {
    // Straight middle finger with a joint every 90 stage units: 0, 90, 180 and the tip at 270
    const straight = hand({
      ...{ 5: [0.45, 0.5], 13: [0.55, 0.5] },
      ...{ 9: [0.5, 0.5], 10: [0.5, 0.4], 11: [0.5, 0.3], 12: [0.5, 0.2] },
    })
    const heightAt = (position: number) =>
      getRingTransform(straight, STAGE, { finger: 'middle', position }).position.y
    const heights = Array.from({ length: 101 }, (_, i) => heightAt(i / 100))

    it('goes from the first phalanx to the last one', () => {
      expect(heightAt(0)).toBeLessThan(45)
      expect(heightAt(0.5)).toBeGreaterThan(90)
      expect(heightAt(0.5)).toBeLessThan(180)
      expect(heightAt(1)).toBeGreaterThan(180)
      expect(heightAt(1)).toBeLessThan(270)
    })

    it('always moves towards the fingertip', () => {
      heights.slice(1).forEach((y, i) => expect(y).toBeGreaterThan(heights[i]))
    })

    it('keeps clear of the joints, where the finger bends', () => {
      const clearance = heights.map((y) =>
        Math.min(...[0, 90, 180, 270].map((j) => Math.abs(y - j)))
      )
      expect(Math.min(...clearance)).toBeGreaterThanOrEqual(90 * 0.25)
    })

    it('leaves more room on the short upper phalanges, so the ring edge clears the joint too', () => {
      const upper = heights.filter((y) => y > 90)
      const clearance = upper.map((y) => Math.min(Math.abs(y - 90), Math.abs(y - 180)))
      expect(Math.min(...clearance)).toBeGreaterThanOrEqual(90 * 0.4)
    })

    it('follows the bend: at the end of a bent finger it turns with the last phalanx', () => {
      // Up, then 90 degrees to the right at the last joint
      const bent = hand({ 9: [0.5, 0.5], 10: [0.5, 0.4], 11: [0.5, 0.3], 12: [0.55, 0.3] })
      const { direction } = getRingTransform(bent, STAGE, { finger: 'middle', position: 1 })
      expect(direction.x).toBeCloseTo(1)
      expect(direction.y).toBeCloseTo(0)
    })

    it('covers both phalanges of the thumb, but not the palm', () => {
      // Palm bone from 1 to 2, then the two phalanges 2-3 and 3-4
      const thumb = hand({ 1: [0.5, 0.6], 2: [0.5, 0.5], 3: [0.5, 0.4], 4: [0.5, 0.3] })
      const y = (position: number) =>
        getRingTransform(thumb, STAGE, { finger: 'thumb', position }).position.y
      expect(y(0)).toBeGreaterThan(0)
      expect(y(0.4)).toBeLessThan(90)
      expect(y(0.6)).toBeGreaterThan(90)
      expect(y(1)).toBeLessThan(180)
    })
  })

  it('keeps rings of overlapping fingers in depth order', () => {
    // Hand seen from the side: the index finger is closer to the camera (smaller z)
    const side = hand({ 5: [0.5, 0.5, -0.1], 6: [0.5, 0.3, -0.1], 9: [0.5, 0.5], 10: [0.5, 0.3] })
    const index = getRingTransform(side, STAGE, { finger: 'index', position: 0.1 })
    const middle = getRingTransform(side, STAGE, { finger: 'middle', position: 0.1 })
    expect(index.position.z).toBeGreaterThan(middle.position.z)
  })
})
