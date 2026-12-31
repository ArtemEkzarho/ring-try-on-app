// What the moves of a finger mean. Knows nothing about the page: distances are in pixels
// towards the goal of the swipe, times in milliseconds.

// A finger moves this far before it is a swipe and not a tap
const SWIPE_START = 10
// A quick flick is enough, a slow swipe has to cover this share of the way
const FLICK_SPEED = 0.4
const ENOUGH_PROGRESS = 0.4
// The speed is measured over the end of the swipe
const SPEED_WINDOW = 80

export interface Move {
  time: number
  distance: number
}

/** Tells a swipe from a tap and from moves in other directions. */
export function recognizeSwipe(distance: number, across: number): 'unclear' | 'swipe' | 'other' {
  if (Math.hypot(distance, across) < SWIPE_START) return 'unclear'
  return distance > Math.abs(across) ? 'swipe' : 'other'
}

/** Share of the way covered, 0..1. Starts from the point where the swipe was recognized. */
export const getProgress = (distance: number, range: number) =>
  Math.min(Math.max((distance - SWIPE_START) / range, 0), 1)

const keepRecent = (moves: Move[], now: number) =>
  moves.filter(({ time }) => now - time < SPEED_WINDOW)

/** Adds a move and forgets the ones too old to matter for the speed. */
export const addMove = (moves: Move[], move: Move) => [...keepRecent(moves, move.time), move]

/** Whether a finger lifted now has gone far or fast enough. */
export function isSwipeCompleted(progress: number, moves: Move[], liftedAt: number) {
  // A finger that rested before it was lifted has no recent moves and so no speed
  const recent = keepRecent(moves, liftedAt)
  const [first, last] = [recent.at(0), recent.at(-1)]
  const speed =
    first && last && last.time > first.time
      ? (last.distance - first.distance) / (last.time - first.time)
      : 0
  return speed > FLICK_SPEED || (progress > ENOUGH_PROGRESS && speed > -FLICK_SPEED)
}
