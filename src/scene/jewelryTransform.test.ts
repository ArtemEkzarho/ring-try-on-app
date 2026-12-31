import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import type { Hand, Landmark } from '../tracking/hand'
import { getJewelryTransform } from './jewelryTransform'

const STAGE = { width: 1600, height: 900 }

/** A hand where only the joints that matter for the ring are placed. */
function hand(joints: Record<number, [number, number, number?]>, isLeft = false): Hand {
  const landmarks: Landmark[] = Array.from({ length: 21 }, (_, i) => {
    const [x, y, z = 0] = joints[i] ?? [0.5, 0.5]
    return { x, y, z }
  })
  return { landmarks, isLeft }
}

/** Where the hole of the jewelry points. */
const getAxis = (rotation: THREE.Quaternion) => new THREE.Vector3(1, 0, 0).applyQuaternion(rotation)

// Middle finger pointing straight up, on the vertical centre line of the frame
const FINGER_UP = hand({ 5: [0.45, 0.5], 9: [0.5, 0.5], 10: [0.5, 0.3], 13: [0.55, 0.5] })

describe('getJewelryTransform', () => {
  it('points the ring axis along the finger as seen on screen', () => {
    const { rotation } = getJewelryTransform(FINGER_UP, STAGE, {
      spot: 'middle',
      position: 0.1,
      isFlipped: false,
    })
    expect(getAxis(rotation).x).toBeCloseTo(0)
    expect(getAxis(rotation).y).toBeCloseTo(1)
  })

  it('accounts for the frame aspect ratio when the finger is diagonal', () => {
    // 160px right and 160px up on a 1600x900 stage is exactly 45 degrees
    const diagonal = hand({ 5: [0.45, 0.5], 9: [0.5, 0.5], 10: [0.6, 0.5 - 160 / 900] })
    const { rotation } = getJewelryTransform(diagonal, STAGE, {
      spot: 'middle',
      position: 0.1,
      isFlipped: false,
    })
    expect(getAxis(rotation).x).toBeCloseTo(Math.SQRT1_2)
    expect(getAxis(rotation).y).toBeCloseTo(Math.SQRT1_2)
  })

  it('places the ring on the finger in stage units, not in a fixed -1..1 square', () => {
    // MCP at x=0.75 of 1600 is 400 right of centre
    const right = hand({ 9: [0.75, 0.5], 10: [0.75, 0.25] })
    const { position } = getJewelryTransform(right, STAGE, {
      spot: 'middle',
      position: 0.1,
      isFlipped: false,
    })
    expect(position.x).toBeCloseTo(400)
    // The phalanx spans 0 to 225 above the centre
    expect(position.y).toBeGreaterThan(0)
    expect(position.y).toBeLessThan(225)
  })

  it('doubles the ring size when the hand appears twice as large', () => {
    const closer = hand({ 5: [0.4, 0.5], 9: [0.5, 0.5], 10: [0.5, 0.1], 13: [0.6, 0.5] })
    const far = getJewelryTransform(FINGER_UP, STAGE, {
      spot: 'middle',
      position: 0.1,
      isFlipped: false,
    }).holeWidth
    expect(
      getJewelryTransform(closer, STAGE, { spot: 'middle', position: 0.1, isFlipped: false })
        .holeWidth / far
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
      0: [0.5, 0.9],
      ...{ 2: [0.1, 0.5], 3: [0.1, 0.3] },
      ...{ 5: [0.3, 0.5], 6: [0.3, 0.3] },
      ...{ 9: [0.5, 0.5], 10: [0.5, 0.3] },
      ...{ 13: [0.7, 0.5], 14: [0.7, 0.3] },
      ...{ 17: [0.9, 0.5], 18: [0.9, 0.3] },
    })
    const { position, rotation } = getJewelryTransform(spread, STAGE, {
      spot: finger,
      position: 0.1,
      isFlipped: false,
    })
    expect(position.x).toBeCloseTo(x)
    expect(getAxis(rotation).y).toBeCloseTo(1)
  })

  it('makes the ring smaller on the pinky than on the middle finger', () => {
    const pinky = getJewelryTransform(FINGER_UP, STAGE, {
      spot: 'pinky',
      position: 0.1,
      isFlipped: false,
    }).holeWidth
    expect(pinky).toBeLessThan(
      getJewelryTransform(FINGER_UP, STAGE, { spot: 'middle', position: 0.1, isFlipped: false })
        .holeWidth
    )
  })

  describe('sliding along the whole finger', () => {
    // Straight middle finger with a joint every 90 stage units: 0, 90, 180 and the tip at 270
    const straight = hand({
      ...{ 5: [0.45, 0.5], 13: [0.55, 0.5] },
      ...{ 9: [0.5, 0.5], 10: [0.5, 0.4], 11: [0.5, 0.3], 12: [0.5, 0.2] },
    })
    const heightAt = (position: number) =>
      getJewelryTransform(straight, STAGE, { spot: 'middle', position, isFlipped: false }).position
        .y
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
      const { rotation } = getJewelryTransform(bent, STAGE, {
        spot: 'middle',
        position: 1,
        isFlipped: false,
      })
      expect(getAxis(rotation).x).toBeCloseTo(1)
      expect(getAxis(rotation).y).toBeCloseTo(0)
    })

    it('covers both phalanges of the thumb, but not the palm', () => {
      // Palm bone from 1 to 2, then the two phalanges 2-3 and 3-4
      const thumb = hand({ 1: [0.5, 0.6], 2: [0.5, 0.5], 3: [0.5, 0.4], 4: [0.5, 0.3] })
      const y = (position: number) =>
        getJewelryTransform(thumb, STAGE, { spot: 'thumb', position, isFlipped: false }).position.y
      expect(y(0)).toBeGreaterThan(0)
      expect(y(0.4)).toBeLessThan(90)
      expect(y(0.6)).toBeGreaterThan(90)
      expect(y(1)).toBeLessThan(180)
    })
  })

  it('keeps rings of overlapping fingers in depth order', () => {
    // Hand seen from the side: the index finger is closer to the camera (smaller z)
    const side = hand({ 5: [0.5, 0.5, -0.1], 6: [0.5, 0.3, -0.1], 9: [0.5, 0.5], 10: [0.5, 0.3] })
    const index = getJewelryTransform(side, STAGE, {
      spot: 'index',
      position: 0.1,
      isFlipped: false,
    })
    const middle = getJewelryTransform(side, STAGE, {
      spot: 'middle',
      position: 0.1,
      isFlipped: false,
    })
    expect(index.position.z).toBeGreaterThan(middle.position.z)
  })

  describe('orientation', () => {
    const AXIS = new THREE.Vector3(1, 0, 0)
    const FACE = new THREE.Vector3(0, 0, 1)
    // Fingers pointing left, knuckles from index (top) to pinky (bottom)
    const pointingLeft = (tilt = 0) =>
      hand({
        ...{ 5: [0.5, 0.4], 9: [0.5, 0.45], 13: [0.5, 0.5], 17: [0.5, 0.55] },
        10: [0.4, 0.45 + tilt, tilt],
      })
    const place = (landmarks: Hand, isFlipped: boolean) =>
      getJewelryTransform(landmarks, STAGE, { spot: 'middle', position: 0.1, isFlipped })

    it('puts the ring on the other way round when flipped, with the same side facing out', () => {
      const normal = place(pointingLeft(), false).rotation
      const flipped = place(pointingLeft(), true).rotation
      expect(AXIS.clone().applyQuaternion(normal).x).toBeCloseTo(-1)
      expect(AXIS.clone().applyQuaternion(flipped).x).toBeCloseTo(1)
      expect(FACE.clone().applyQuaternion(flipped).z).toBeCloseTo(
        FACE.clone().applyQuaternion(normal).z
      )
    })

    it('does not spin around the finger when the detector wobbles', () => {
      const steady = place(pointingLeft(), false).rotation
      for (const tilt of [0.002, -0.002]) {
        const angle = steady.angleTo(place(pointingLeft(tilt), false).rotation)
        expect(THREE.MathUtils.radToDeg(angle)).toBeLessThan(5)
      }
    })

    it.each(['middle', 'thumb'] as const)(
      'keeps its front on the back of either hand: %s',
      (spot) => {
        // Fingers up, the thumb on the side of the index finger
        const thumbOnTheLeft = {
          ...{ 0: [0.5, 0.8], 2: [0.42, 0.65], 3: [0.36, 0.55], 4: [0.32, 0.48] },
          ...{ 5: [0.45, 0.5], 9: [0.5, 0.5], 10: [0.5, 0.3], 13: [0.55, 0.5], 17: [0.6, 0.5] },
        } satisfies Record<number, [number, number]>
        const thumbOnTheRight = Object.fromEntries(
          Object.entries(thumbOnTheLeft).map(([joint, [x, y]]) => [joint, [1 - x, y]])
        ) as typeof thumbOnTheLeft
        const front = (on: Hand) => {
          const { rotation } = getJewelryTransform(on, STAGE, {
            spot,
            position: 0.1,
            isFlipped: false,
          })
          return FACE.clone().applyQuaternion(rotation).z
        }

        const [right, left] = [false, true]
        expect(front(hand(thumbOnTheLeft, right))).toBeCloseTo(1)
        expect(front(hand(thumbOnTheRight, left))).toBeCloseTo(1)
        // Palms to the camera
        expect(front(hand(thumbOnTheRight, right))).toBeCloseTo(-1)
        expect(front(hand(thumbOnTheLeft, left))).toBeCloseTo(-1)
      }
    )
  })
})

describe('bracelet', () => {
  // Fingers up, wrist 270 stage units below the middle knuckle, knuckles 160 apart
  const FRONT = new THREE.Vector3(0, 0, 1)
  const WRIST = { 0: [0.5, 0.7], 9: [0.5, 0.4] } as const
  const rightBack = hand({ 0: [...WRIST[0]], 5: [0.45, 0.4], 9: [...WRIST[9]], 17: [0.55, 0.4] })
  const rightPalm = hand({ 0: [...WRIST[0]], 5: [0.55, 0.4], 9: [...WRIST[9]], 17: [0.45, 0.4] })
  const leftBack = { ...rightPalm, isLeft: true }
  const leftPalm = { ...rightBack, isLeft: true }
  const wear = (on: Hand, position = 0, isFlipped = false) =>
    getJewelryTransform(on, STAGE, { spot: 'wrist', position, isFlipped })
  const WRIST_Y = -180

  it('sits on the forearm, behind the wrist', () => {
    const { position } = wear(rightBack)
    expect(position.x).toBeCloseTo(0)
    expect(position.y).toBeLessThan(WRIST_Y)
  })

  it('moves up the arm, away from the hand', () => {
    expect(wear(rightBack, 1).position.y).toBeLessThan(wear(rightBack, 0).position.y - 50)
  })

  it('stays clear of the wrist, where the hand bends', () => {
    // The bracelet is a bit over half as wide along the arm as its opening
    const { position, holeWidth } = wear(rightBack)
    expect(WRIST_Y - position.y).toBeGreaterThan(holeWidth * 0.3)
  })

  it('keeps its gap on the palm side of either hand', () => {
    const front = (on: Hand, isFlipped = false) =>
      FRONT.clone().applyQuaternion(wear(on, 0, isFlipped).rotation).z
    expect(front(rightBack)).toBeCloseTo(1)
    expect(front(leftBack)).toBeCloseTo(1)
    expect(front(rightPalm)).toBeCloseTo(-1)
    expect(front(leftPalm)).toBeCloseTo(-1)
    expect(front(rightBack, true)).toBeCloseTo(1)
  })
})
