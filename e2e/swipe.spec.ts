import { expect, test, type Point, type TryOn } from './tryOn'

const SCREENS = [
  { name: 'phone', width: 390, height: 844 },
  { name: 'small phone', width: 320, height: 568 },
  { name: 'phone on its side', width: 844, height: 390 },
  { name: 'tablet', width: 1280, height: 800 },
]

for (const { name, width, height } of SCREENS) {
  test.describe(name, () => {
    test.use({ viewport: { width, height }, hasTouch: true, isMobile: true })

    // The panel is below the camera, or to the right of it on wide screens
    const isSideways = width > height
    const away = (distance: number): Point => (isSideways ? [distance, 0] : [0, distance])
    const across = (distance: number): Point => (isSideways ? [0, distance] : [distance, 0])

    const getEdges = async (tryOn: TryOn) => {
      const { panel, video, view, jewelry } = await tryOn.getLayout()
      expect(Math.abs(jewelry.left - video.left)).toBeLessThanOrEqual(1)
      expect(Math.abs(jewelry.right - video.right)).toBeLessThanOrEqual(1)
      expect(video.left).toBeLessThanOrEqual(1)
      expect(video.top).toBeLessThanOrEqual(view.top + 1)
      return isSideways
        ? { panel: panel.left, video: video.right }
        : { panel: panel.top, video: video.bottom }
    }

    const setUp = async (tryOn: TryOn) => {
      await tryOn.openCamera('wear=ring-10-gold_thumb-10')
      const { panel } = await getEdges(tryOn)
      return {
        edge: panel,
        size: (isSideways ? width : height) - panel,
        // Swipes start on a button, which they must not press
        start: await tryOn.getCenter(tryOn.spot('Middle finger')),
      }
    }

    test('moves the panel with the finger', async ({ page, tryOn }) => {
      const { edge, size, start } = await setUp(tryOn)

      await test.step('comes back when let go early', async () => {
        await tryOn.swipe(start, away(size * 0.3), {
          hold: 150,
          beforeRelease: async () => {
            const { panel, video } = await getEdges(tryOn)
            // The first 10 pixels tell a swipe from a tap
            expect(Math.abs(panel - edge - (size * 0.3 - 10))).toBeLessThanOrEqual(2)
            expect(video).toBeGreaterThanOrEqual(panel - 1)
          },
        })
        expect(await tryOn.isPanelHidden()).toBe(false)
        expect((await getEdges(tryOn)).panel).toBe(edge)
      })

      await test.step('hides after a long swipe', async () => {
        await tryOn.swipe(start, away(size * 0.75), { hold: 150 })
        expect(await tryOn.isPanelHidden()).toBe(true)
        const { view } = await tryOn.getLayout()
        expect(isSideways ? view.right : view.bottom).toBe(isSideways ? width : height)
        await expect(page).toHaveURL(/panel=hidden/)
      })

      await test.step('returns with a swipe over the camera', async () => {
        await tryOn.swipe([width * 0.4, height * 0.5], away(-size * 0.5), {
          hold: 150,
          beforeRelease: async () => {
            const { panel, video } = await getEdges(tryOn)
            expect(video).toBeGreaterThanOrEqual(panel - 1)
            await expect(tryOn.spot('Ring finger')).toBeVisible()
          },
        })
        expect(await tryOn.isPanelHidden()).toBe(false)
        expect((await getEdges(tryOn)).panel).toBe(edge)
      })

      await test.step('needs only a flick', async () => {
        // A busy phone reports the whole flick as a single move
        for (const steps of [2, 1]) {
          await tryOn.swipe(start, away(60), { steps, pause: 8 })
          expect(await tryOn.isPanelHidden()).toBe(true)
          const tab = await tryOn.getCenter(tryOn.button('Show panel'))
          await tryOn.swipe(tab, away(-60), { steps, pause: 8 })
          expect(await tryOn.isPanelHidden()).toBe(false)
        }
      })

      await test.step('comes back when the swipe is interrupted', async () => {
        const touch = await tryOn.startTouch(start)
        for (let distance = 12; distance <= 84; distance += 12) {
          const [dx, dy] = away(distance)
          await touch.moveTo([start[0] + dx, start[1] + dy])
        }
        await touch.cancel()
        await tryOn.settle()
        expect((await getEdges(tryOn)).panel).toBe(edge)
      })

      await expect(tryOn.worn).toHaveCount(2)
    })

    test('does not get in the way of anything else', async ({ page, tryOn }) => {
      const { edge, size, start } = await setUp(tryOn)

      await test.step('ignores other directions', async () => {
        await tryOn.swipe(start, across(90))
        await tryOn.swipe(start, away(-90))
        expect((await getEdges(tryOn)).panel).toBe(edge)
        await expect(tryOn.worn).toHaveCount(2)
      })

      await test.step('leaves sliders alone', async () => {
        const box = (await tryOn.position.boundingBox())!
        await tryOn.swipe([box.x + 38, box.y + box.height / 2], [box.width / 2, 0])
        expect(Number(await tryOn.position.inputValue())).toBeGreaterThan(0.3)
        expect(await tryOn.isPanelHidden()).toBe(false)
      })

      await test.step('leaves taps alone', async () => {
        await tryOn.spot('Index finger').tap()
        await expect(tryOn.worn).toHaveCount(3)
        await tryOn.button('Hide panel').tap()
        await tryOn.settle()
        expect(await tryOn.isPanelHidden()).toBe(true)
      })

      await test.step('leaves an open photo alone', async () => {
        await tryOn.shutter.tap()
        await expect(tryOn.photo).toBeVisible()
        await tryOn.swipe([width / 2, height / 2], away(-120))
        await expect(tryOn.photo).toBeVisible()
        expect(await tryOn.isPanelHidden()).toBe(true)
        await page.keyboard.press('Escape')
        await tryOn.button('Show panel').tap()
        await tryOn.settle()
      })

      await test.step('works with a mouse as well', async () => {
        const [dx, dy] = away(size * 0.7)
        await page.mouse.move(...start)
        await page.mouse.down()
        await page.mouse.move(start[0] + dx, start[1] + dy, { steps: 12 })
        await page.waitForTimeout(150)
        await page.mouse.up()
        await tryOn.settle()
        expect(await tryOn.isPanelHidden()).toBe(true)
        await tryOn.button('Show panel').click()
        await expect(tryOn.worn).toHaveCount(3)
      })
    })
  })
}
