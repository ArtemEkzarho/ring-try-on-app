import { expect, test } from './tryOn'

const SECONDS = 5

declare global {
  interface Window {
    detections: { sentAt: number; delays: number[] }
  }
}

test.use({ deviceScaleFactor: 3 })

test('follows a moving hand with four pieces on', async ({ page, tryOn }) => {
  // A frame goes to the worker as an ImageBitmap and is drawn once it comes back
  await page.addInitScript(() => {
    window.detections = { sentAt: 0, delays: [] }
    const { postMessage } = Worker.prototype
    Worker.prototype.postMessage = function (...args: [unknown, never]) {
      window.detections.sentAt = performance.now()
      return postMessage.apply(this, args)
    }
    const { drawImage } = CanvasRenderingContext2D.prototype
    CanvasRenderingContext2D.prototype.drawImage = function (...args: unknown[]) {
      if (args[0] instanceof ImageBitmap) {
        window.detections.delays.push(performance.now() - window.detections.sentAt)
      }
      return drawImage.apply(this, args as never)
    }
  })
  await tryOn.openCamera('wear=ring-10_thumb-10_index-10_wrist-0')
  await page.waitForTimeout(1500)

  const delays = await page.evaluate(async (seconds) => {
    window.detections.delays = []
    await new Promise((resolve) => setTimeout(resolve, seconds * 1000))
    return window.detections.delays.sort((a, b) => a - b)
  }, SECONDS)
  const getDelay = (share: number) => Math.round(delays[Math.floor((delays.length - 1) * share)])
  const framesPerSecond = delays.length / SECONDS

  console.log(
    `${framesPerSecond.toFixed(1)} fps, detection: usually ${getDelay(0.5)} ms, at worst ${getDelay(0.95)} ms`
  )
  // Cameras give 30 frames a second
  expect(framesPerSecond).toBeGreaterThan(30)
})
