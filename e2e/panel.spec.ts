import { expect, test, type Edges, type TryOn } from './tryOn'

const SCREENS = [
  { name: 'phone', width: 390, height: 844, insets: null },
  { name: 'iPhone with a notch', width: 390, height: 844, insets: { top: 47, bottom: 34 } },
  { name: 'phone on its side', width: 844, height: 390, insets: null },
  { name: 'computer', width: 1280, height: 800, insets: null },
]

interface Moment {
  /** Pixels between the video and the panel */
  gap: number
  /** Drawn pixels of the jewelry */
  jewelry: number
}

declare global {
  interface Window {
    moments: Promise<Moment[]>
  }
}

/** Presses a button and watches the page frame by frame while the panel moves. */
async function watchMovement({ page, button }: TryOn, name: string) {
  await page.evaluate(() => {
    const copy = Object.assign(document.createElement('canvas'), { width: 80, height: 45 })
    const context = copy.getContext('2d', { willReadFrequently: true })!
    const getBox = (selector: string) => document.querySelector(selector)!.getBoundingClientRect()
    const { width, height } = getBox('.panel-tab')
    const isSideways = height > width

    const look = (): Moment => {
      context.clearRect(0, 0, copy.width, copy.height)
      const canvas = document.querySelector<HTMLCanvasElement>('canvas[data-engine]')!
      context.drawImage(canvas, 0, 0, copy.width, copy.height)
      const { data } = context.getImageData(0, 0, copy.width, copy.height)
      const [video, panel] = [getBox('.video-stage'), getBox('.controls')]
      return {
        gap: isSideways ? panel.left - video.right : panel.top - video.bottom,
        jewelry: data.filter((value, i) => i % 4 === 3 && value > 100).length,
      }
    }
    window.moments = new Promise((resolve) => {
      const moments: Moment[] = []
      const watch = () => {
        moments.push(look())
        if (moments.length < 60) requestAnimationFrame(watch)
        else resolve(moments)
      }
      requestAnimationFrame(watch)
    })
  })
  await button(name).click()
  return page.evaluate(() => window.moments)
}

function expectSmooth(moments: Moment[]) {
  const usual = moments.at(-1)!.jewelry
  const blankMoments = moments.filter(({ jewelry }) => jewelry < usual / 3)
  expect(usual).toBeGreaterThan(0)
  expect(Math.max(...moments.map(({ gap }) => gap)), 'empty space').toBeLessThanOrEqual(1)
  expect(blankMoments.length, 'moments without jewelry').toBeLessThanOrEqual(1)
}

/** Browsers place the canvas on whole pixels, the video anywhere. */
function expectSamePlace(actual: Edges, expected: Edges) {
  for (const edge of ['left', 'top', 'right', 'bottom'] as const) {
    expect(Math.abs(actual[edge] - expected[edge]), edge).toBeLessThanOrEqual(1)
  }
}

for (const { name, width, height, insets } of SCREENS) {
  test.describe(name, () => {
    test.use({ viewport: { width, height } })

    test('hides the panel and brings it back', async ({ page, tryOn }) => {
      if (insets) {
        const session = await page.context().newCDPSession(page)
        await session.send('Emulation.setSafeAreaInsetsOverride', { insets })
      }
      await tryOn.openCamera('wear=ring-10-gold_thumb-10')
      const shown = await tryOn.getLayout()
      expectSamePlace(shown.jewelry, shown.video)

      expectSmooth(await watchMovement(tryOn, 'Hide panel'))
      const hidden = await tryOn.getLayout()
      expect(hidden.view).toEqual({ left: 0, top: shown.view.top, right: width, bottom: height })
      expectSamePlace(hidden.jewelry, hidden.video)
      for (const { tab, shutter } of [shown, hidden]) {
        for (const { left, top, right, bottom } of [tab, shutter]) {
          expect(Math.min(left, top)).toBeGreaterThanOrEqual(0)
          expect(right).toBeLessThanOrEqual(width + 1)
          expect(bottom).toBeLessThanOrEqual(height + 1)
        }
      }
      expect(
        hidden.tab.left >= hidden.shutter.right || hidden.tab.bottom <= hidden.shutter.top,
        'the tab is clear of the shutter'
      ).toBe(true)
      expect((await tryOn.getOverflow()).page).toBe(0)
      await expect(page.getByRole('slider')).toHaveCount(0)
      await expect(tryOn.spot('Ring finger')).toHaveCount(0)
      await expect(page).toHaveURL(/panel=hidden/)

      await page.reload()
      await tryOn.startCamera()
      await tryOn.waitForHand()
      expect((await tryOn.getLayout()).view).toEqual(hidden.view)

      expectSmooth(await watchMovement(tryOn, 'Show panel'))
      expect(await tryOn.getLayout()).toEqual(shown)
      await expect(page).not.toHaveURL(/panel/)
      await tryOn.spot('Middle finger').click()
      await expect(tryOn.worn).toHaveCount(3)
    })
  })
}
