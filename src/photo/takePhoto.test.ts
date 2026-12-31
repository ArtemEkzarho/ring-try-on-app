import { describe, expect, it } from 'vitest'
import { getPhotoLayout } from './takePhoto'

describe('getPhotoLayout', () => {
  // A wide video covers a tall phone screen, so its sides are cut off
  const view = { left: 0, top: 0, width: 400, height: 600 }
  const stage = { left: -300, top: 0, width: 1000, height: 600 }

  it('keeps only the part of the video that is on the screen', () => {
    expect(getPhotoLayout(view, stage, 1000)).toEqual({
      width: 400,
      height: 600,
      stage: { x: -300, y: 0, width: 1000, height: 600 },
    })
  })

  it('uses all the detail of the sharpest layer', () => {
    expect(getPhotoLayout(view, stage, 2000)).toEqual({
      width: 800,
      height: 1200,
      stage: { x: -600, y: 0, width: 2000, height: 1200 },
    })
  })

  it('does not depend on where the view is on the page', () => {
    const move = (box: typeof view) => ({ ...box, left: box.left + 50, top: box.top + 80 })
    expect(getPhotoLayout(move(view), move(stage), 1000)).toEqual(getPhotoLayout(view, stage, 1000))
  })

  it('keeps photos from large screens small enough to send', () => {
    const { width, height } = getPhotoLayout(
      { left: 0, top: 0, width: 2560, height: 1440 },
      { left: 0, top: 0, width: 2560, height: 1440 },
      5120
    )
    expect([width, height]).toEqual([2048, 1152])
  })
})
