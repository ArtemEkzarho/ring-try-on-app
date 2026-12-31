// Kept free of three.js, so the start screen can use it without loading the 3D code

/** Fingers wear a ring, the wrist wears a bracelet */
export const SPOTS = ['thumb', 'index', 'middle', 'ring', 'pinky', 'wrist'] as const

export type Spot = (typeof SPOTS)[number]
export type Finger = Exclude<Spot, 'wrist'>

export const METALS = ['silver', 'gold', 'rose'] as const

export type Metal = (typeof METALS)[number]

export interface Placement {
  spot: Spot
  metal: Metal
  /**
   * Where the piece sits, starting from the palm: 1 = near the fingertip for a ring, well up the
   * arm for a bracelet
   */
  position: number
  /** Put on from the other side, so the edge that faced the palm faces away from it */
  isFlipped: boolean
  /** Turned around the finger or arm, in degrees from -180 to 180. 0 = front on the back of the hand */
  turn: number
}

// Close to the palm, where both rings and bracelets are usually worn
const DEFAULT_POSITION = 0.1

export const createPlacement = (spot: Spot, metal: Metal = 'silver'): Placement => ({
  spot,
  metal,
  position: DEFAULT_POSITION,
  isFlipped: false,
  turn: 0,
})

// MediaPipe landmarks from the knuckle to the fingertip. The thumb has one phalanx less:
// the bone below landmark 2 is inside the palm.
const FINGER_JOINTS: Record<Finger, number[]> = {
  thumb: [2, 3, 4],
  index: [5, 6, 7, 8],
  middle: [9, 10, 11, 12],
  ring: [13, 14, 15, 16],
  pinky: [17, 18, 19, 20],
}

// The part of each phalanx a ring may use (0 = lower joint, 1 = upper joint). The finger bends
// at the joints, so the whole width of the ring has to stay clear of them. The upper phalanges
// are shorter, which leaves less room; the last one ends at the tip, where nothing bends.
const USABLE_RANGES = [
  { start: 0.3, end: 0.7 },
  { start: 0.42, end: 0.58 },
  { start: 0.45, end: 0.7 },
]

/**
 * Finds the phalanx a ring position falls on. Every phalanx gets an equal share of the
 * 0..1 range; crossing a joint skips over the area around it.
 */
export function locateOnFinger(finger: Finger, position: number) {
  const joints = FINGER_JOINTS[finger]
  const phalanxCount = joints.length - 1
  const scaled = position * phalanxCount
  const phalanx = Math.min(Math.floor(scaled), phalanxCount - 1)

  // The thumb has no middle phalanx
  const isLast = phalanx === phalanxCount - 1
  const { start, end } = USABLE_RANGES[isLast ? 2 : phalanx]

  return {
    phalanx,
    phalanxCount,
    /** Landmarks at both ends of the phalanx */
    from: joints[phalanx],
    to: joints[phalanx + 1],
    /** Position on that phalanx: 0 = lower joint, 1 = upper joint */
    along: start + (scaled - phalanx) * (end - start),
  }
}
