// Kept free of three.js, so the start screen can use it without loading the 3D code

export type Finger = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky'

export interface RingPlacement {
  finger: Finger
  /** Where the ring sits along the whole finger: 0 = next to the palm, 1 = near the tip */
  position: number
}

/** Low on the first phalanx, where rings are usually worn */
export const DEFAULT_RING_POSITION = 0.1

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
export function locateOnFinger({ finger, position }: RingPlacement) {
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
