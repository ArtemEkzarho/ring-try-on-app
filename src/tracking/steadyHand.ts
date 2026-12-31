import type { Hand } from './hand'
import { smoothLandmarks } from './smoothLandmarks'

// Frames it takes to change the mind about which hand it is
const MAX_VOTES = 10

/**
 * Makes one steady hand out of what the detector sees in single frames. The returned function
 * has to get every frame, also the ones without a hand.
 */
export function createHandSteadier() {
  let previous: Hand | null = null
  let leftVotes = 0

  return (next: Hand | null): Hand | null => {
    if (!next) {
      previous = null
      return null
    }
    // Left and right get mixed up in single frames, which would turn the jewelry around
    if (!previous) leftVotes = 0
    leftVotes = Math.max(-MAX_VOTES, Math.min(MAX_VOTES, leftVotes + (next.isLeft ? 1 : -1)))
    previous = {
      landmarks: smoothLandmarks(previous?.landmarks ?? null, next.landmarks),
      isLeft: leftVotes > 0,
    }
    return previous
  }
}
