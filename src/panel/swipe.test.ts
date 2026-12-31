import { describe, expect, it } from 'vitest'
import { getProgress, isSwipeCompleted, recognizeSwipe } from './swipe'

describe('recognizeSwipe', () => {
  it('waits while it may still be a tap', () => {
    expect(recognizeSwipe(0, 0)).toBe('unclear')
    expect(recognizeSwipe(6, 6)).toBe('unclear')
  })

  it('sees a swipe towards the goal, even if it is not quite straight', () => {
    expect(recognizeSwipe(12, 0)).toBe('swipe')
    expect(recognizeSwipe(12, -8)).toBe('swipe')
  })

  it('leaves moves in other directions alone', () => {
    expect(recognizeSwipe(-12, 0)).toBe('other')
    expect(recognizeSwipe(3, 12)).toBe('other')
    expect(recognizeSwipe(3, -12)).toBe('other')
  })
})

describe('getProgress', () => {
  it('starts from zero, so the panel does not jump when the swipe is recognized', () => {
    expect(getProgress(10, 200)).toBe(0)
    expect(getProgress(110, 200)).toBe(0.5)
  })

  it('stays between the ends however far the finger goes', () => {
    expect(getProgress(-300, 200)).toBe(0)
    expect(getProgress(900, 200)).toBe(1)
  })
})

describe('isSwipeCompleted', () => {
  const swipe = (...moves: Array<[time: number, distance: number]>) =>
    moves.map(([time, distance]) => ({ time, distance }))
  const slow = swipe([0, 10], [100, 20], [200, 30], [250, 35], [300, 40])

  it('needs a slow swipe to go far enough', () => {
    expect(isSwipeCompleted(0.3, slow, 300)).toBe(false)
    expect(isSwipeCompleted(0.5, slow, 300)).toBe(true)
  })

  it('takes a quick flick at any distance', () => {
    expect(isSwipeCompleted(0.1, swipe([0, 10], [16, 25], [32, 45]), 40)).toBe(true)
  })

  it('goes back when the finger flicks back', () => {
    expect(isSwipeCompleted(0.8, swipe([0, 180], [16, 160], [32, 140]), 40)).toBe(false)
  })

  it('judges the speed by the end of the swipe', () => {
    const slowedDown = swipe([0, 0], [20, 50], [100, 52], [150, 54])
    expect(isSwipeCompleted(0.2, slowedDown, 160)).toBe(false)
  })

  it('forgets the speed when the finger rests before it is lifted', () => {
    expect(isSwipeCompleted(0.1, swipe([0, 10], [16, 25], [32, 45]), 300)).toBe(false)
  })
})
