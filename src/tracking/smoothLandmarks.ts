import { MIDDLE_KNUCKLE, WRIST, type Landmark } from './hand'

// Share of the movement applied when the hand is still; lower is steadier
const STILL_SMOOTHING = 0.25
// Movement between two frames, relative to the hand size, that is followed without smoothing
const FAST_MOVEMENT = 0.05

/**
 * Removes the detector's jitter from a hand held still, without trailing behind a moving one:
 * the further a landmark has moved, the more directly it is followed.
 */
export function smoothLandmarks(previous: Landmark[] | null, next: Landmark[]): Landmark[] {
  if (!previous) return next

  const [wrist, middleKnuckle] = [next[WRIST], next[MIDDLE_KNUCKLE]]
  const handSize = Math.hypot(middleKnuckle.x - wrist.x, middleKnuckle.y - wrist.y) || 1

  return next.map((landmark, i) => {
    const from = previous[i]
    const movement = Math.hypot(landmark.x - from.x, landmark.y - from.y) / handSize
    const speed = Math.min(1, movement / FAST_MOVEMENT)
    const share = STILL_SMOOTHING + (1 - STILL_SMOOTHING) * speed

    return {
      x: from.x + (landmark.x - from.x) * share,
      y: from.y + (landmark.y - from.y) * share,
      z: from.z + (landmark.z - from.z) * share,
    }
  })
}
