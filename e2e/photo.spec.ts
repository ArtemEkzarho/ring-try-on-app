import { statSync } from 'node:fs'
import { expect, test, type TryOn } from './tryOn'

const LOOK = 'wear=ring-10-gold_thumb-10-rose_wrist-0'

declare global {
  interface Window {
    shared: Array<{ type: string; size: number; url?: string }>
  }
}

const takePhoto = async (tryOn: TryOn) => {
  await tryOn.shutter.click()
  await expect(tryOn.photo).toBeVisible()
}

/** How much the photo differs from the screen on average, 0..255. */
const compareWithScreen = ({ photo }: TryOn, screenshot: Buffer) =>
  photo.locator('img').evaluate(async (photo: HTMLImageElement, base64) => {
    const screen = new Image()
    screen.src = `data:image/png;base64,${base64}`
    await Promise.all([screen.decode(), photo.decode()])
    const width = 200
    const height = Math.round((width * screen.height) / screen.width)

    const getPixels = (image: HTMLImageElement, isMirrored = false) => {
      const canvas = Object.assign(document.createElement('canvas'), { width, height })
      const context = canvas.getContext('2d')!
      if (isMirrored) {
        context.translate(width, 0)
        context.scale(-1, 1)
      }
      context.imageSmoothingQuality = 'high'
      context.drawImage(image, 0, 0, width, height)
      return context.getImageData(0, 0, width, height).data
    }
    const seen = getPixels(screen)
    const compare = (pixels: Uint8ClampedArray) =>
      pixels.reduce((sum, value, i) => sum + Math.abs(value - seen[i]), 0) / (width * height * 3)

    return { asSeen: compare(getPixels(photo)), mirrored: compare(getPixels(photo, true)) }
  }, screenshot.toString('base64'))

for (const camera of ['front', 'back']) {
  test(`looks like what was on the screen, ${camera} camera`, async ({ page, tryOn }) => {
    if (camera === 'back') {
      await page.addInitScript(() => {
        const { getSettings } = MediaStreamTrack.prototype
        MediaStreamTrack.prototype.getSettings = function () {
          return { ...getSettings.call(this), facingMode: 'environment' }
        }
      })
    }
    await tryOn.openCamera(LOOK)
    const screenshot = await page.locator('.camera-container').screenshot({
      style: '.camera-container > :not(.video-stage), .panel-tab { visibility: hidden !important }',
    })
    await takePhoto(tryOn)
    const { asSeen, mirrored } = await compareWithScreen(tryOn, screenshot)
    expect(asSeen).toBeLessThan(6)
    expect(mirrored).toBeGreaterThan(asSeen * 2)
  })
}

test('can be shared, saved and closed', async ({ page, tryOn }, testInfo) => {
  await page.addInitScript(() => {
    window.shared = []
    navigator.canShare = () => true
    navigator.share = async ({ files, url } = {}) => {
      window.shared.push({ type: files![0].type, size: files![0].size, url })
    }
  })
  await tryOn.openCamera(LOOK)
  await takePhoto(tryOn)

  await test.step('shares the photo with the link', async () => {
    await tryOn.button('Share').click()
    const [{ type, size, url }] = await page.evaluate(() => window.shared)
    expect(type).toBe('image/jpeg')
    expect(size).toBeGreaterThan(30_000)
    expect(url).toBe(page.url())
  })

  await test.step('saves a file', async () => {
    const download = page.waitForEvent('download')
    await page.getByRole('link', { name: 'Save photo' }).click()
    const path = testInfo.outputPath('photo.jpg')
    await (await download).saveAs(path)
    expect((await download).suggestedFilename()).toBe('jewelry-try-on.jpg')
    expect(statSync(path).size).toBeGreaterThan(30_000)
  })

  await test.step('copies the link', async () => {
    await tryOn.button('Copy link').click()
    await expect(tryOn.button('Link copied')).toBeVisible()
    expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(page.url())
  })

  await test.step('closes with a key, a button or a tap outside', async () => {
    await page.keyboard.press('Escape')
    await expect(tryOn.photo).toHaveCount(0)
    await takePhoto(tryOn)
    await tryOn.button('Close photo').click()
    await expect(tryOn.photo).toHaveCount(0)
    await takePhoto(tryOn)
    await page.mouse.click(5, 5)
    await expect(tryOn.photo).toHaveCount(0)
  })

  await test.step('works with the jewelry hidden', async () => {
    await tryOn.button('Show jewelry').click()
    await takePhoto(tryOn)
  })
})

test('fits every screen', async ({ page, tryOn }) => {
  await tryOn.openCamera(LOOK)
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [667, 375],
    [568, 320],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height })
    await tryOn.waitForHand()
    await takePhoto(tryOn)
    const { dialog, photo, actions, isWholePhoto } = await tryOn.photo.evaluate((dialog) => {
      const image = dialog.querySelector('img')!
      const box = image.getBoundingClientRect()
      return {
        dialog: dialog.getBoundingClientRect().toJSON(),
        photo: box.toJSON(),
        actions: dialog.querySelector('.photo-actions')!.getBoundingClientRect().toJSON(),
        isWholePhoto:
          Math.abs(box.width / box.height - image.naturalWidth / image.naturalHeight) < 0.02,
      }
    })
    const screen = `${width}x${height}`
    expect.soft(isWholePhoto, screen).toBe(true)
    expect.soft(photo.height, screen).toBeGreaterThan(80)
    expect.soft(Math.min(dialog.left, dialog.top), screen).toBeGreaterThanOrEqual(0)
    expect.soft(dialog.right, screen).toBeLessThanOrEqual(width)
    expect.soft(dialog.bottom, screen).toBeLessThanOrEqual(height)
    expect.soft(Math.max(photo.right, actions.right), screen).toBeLessThanOrEqual(dialog.right + 1)
    expect
      .soft(Math.max(photo.bottom, actions.bottom), screen)
      .toBeLessThanOrEqual(dialog.bottom + 1)
    await page.keyboard.press('Escape')
  }
})

test.describe('when it fails', () => {
  test.use({ allowsErrors: true })

  test('says so and works on the next try', async ({ page, tryOn }) => {
    await page.addInitScript(() => {
      const { toBlob } = HTMLCanvasElement.prototype
      HTMLCanvasElement.prototype.toBlob = function (callback) {
        HTMLCanvasElement.prototype.toBlob = toBlob
        callback(null)
      }
    })
    await tryOn.openCamera(LOOK)
    const message = page.getByText('The photo didn’t come out')
    await tryOn.shutter.click()
    await expect(message).toBeVisible()
    await expect(tryOn.photo).toHaveCount(0)

    await takePhoto(tryOn)
    await expect(message).toHaveCount(0)
  })

  test('takes the message away after a while', async ({ page, tryOn }) => {
    await page.addInitScript(() => {
      HTMLCanvasElement.prototype.toBlob = (callback) => callback(null)
    })
    await tryOn.openCamera(LOOK)
    await tryOn.shutter.click()
    await expect(page.getByText('The photo didn’t come out')).toBeVisible()
    await expect(page.getByText('The photo didn’t come out')).toHaveCount(0)
  })
})
