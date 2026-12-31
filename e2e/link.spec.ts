import { expect, test } from './tryOn'

/** Counts how often the page changes its address. */
const countAddressChanges = `
  window.addressChanges = 0
  const replaceState = history.replaceState
  history.replaceState = function (...args) {
    window.addressChanges++
    return replaceState.apply(this, args)
  }
`
declare global {
  interface Window {
    addressChanges: number
    requestedCameras: unknown[]
  }
}

test('leaves a link without settings as it was', async ({ page, tryOn }) => {
  await page.addInitScript(countAddressChanges)
  await page.goto('/?utm_source=mail#top')
  await tryOn.settle()
  await expect(page).toHaveURL('/?utm_source=mail#top')
  expect(await page.evaluate(() => window.addressChanges)).toBe(0)
})

test('opens the same look from the link', async ({ page, tryOn }) => {
  await tryOn.open()
  await tryOn.chooseMetal('Gold')
  await tryOn.spot('Wrist').click()
  await tryOn.chooseMetal('Rose gold')
  await tryOn.position.fill('0.6')
  await tryOn.turn.fill('-90')
  await tryOn.button('Flip bracelet on the wrist').click()
  await expect(page).toHaveURL('/?lang=en&wear=ring-10-gold_wrist-60-flipped-270deg-rose')

  await page.reload()
  await expect(tryOn.worn).toHaveCount(2)
  await expect(tryOn.metal('Rose gold')).toBeChecked()
  await expect(tryOn.position).toHaveValue('0.6')
  await expect(tryOn.turn).toHaveValue('-90')
  await expect(tryOn.button('Flip bracelet on the wrist')).toHaveAttribute('aria-pressed', 'true')
})

test('updates the link once per dragging, as Safari limits how often', async ({ page, tryOn }) => {
  await page.addInitScript(countAddressChanges)
  await tryOn.open()
  await tryOn.position.evaluate(async (slider: HTMLInputElement) => {
    const { set } = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!
    for (let step = 0; step <= 200; step++) {
      set!.call(slider, step / 200)
      slider.dispatchEvent(new Event('input', { bubbles: true }))
      if (step % 4 === 0) await new Promise((resolve) => setTimeout(resolve, 15))
    }
  })
  await expect(page).toHaveURL('/?lang=en&wear=ring-100')
  expect(await page.evaluate(() => window.addressChanges)).toBe(1)
})

test('keeps what is shown and the camera in the link', async ({ page, tryOn }) => {
  await page.addInitScript(() => {
    window.requestedCameras = []
    const { mediaDevices } = navigator
    const getUserMedia = mediaDevices.getUserMedia.bind(mediaDevices)
    mediaDevices.getUserMedia = (constraints) => {
      window.requestedCameras.push((constraints!.video as MediaTrackConstraints).facingMode)
      return getUserMedia(constraints)
    }
  })
  await tryOn.openCamera()
  await tryOn.button('Hand points').click()
  await tryOn.button('Show jewelry').click()
  await expect(page).toHaveURL('/?lang=en&jewelry=hidden&points=shown')

  await tryOn.openCamera('jewelry=hidden&points=shown&camera=front')
  expect(await page.evaluate(() => window.requestedCameras)).toEqual(['user'])
  await expect(tryOn.jewelryCanvas).toHaveCount(0)
  // The video frame and the points
  await expect(page.locator('canvas')).toHaveCount(2)

  await tryOn.button('Show jewelry').click()
  await expect(tryOn.jewelryCanvas).toBeVisible()
  await expect(page).toHaveURL('/?lang=en&points=shown&camera=front')
  // Test cameras face the user like webcams do, so the other one is the back camera
  await tryOn.button('Flip camera').click()
  await expect(page).toHaveURL('/?lang=en&points=shown')
})

test('remembers that nothing is worn', async ({ page, tryOn }) => {
  await tryOn.open()
  await tryOn.spot('Ring finger').click()
  await expect(page).toHaveURL('/?lang=en&wear=none')
  await page.reload()
  await expect(tryOn.button('Open camera')).toBeVisible()
  await expect(tryOn.worn).toHaveCount(0)
})

test('opens links from when all pieces had the same metal', async ({ page }) => {
  await page.goto('/?wear=ring-10_wrist-0&metal=gold')
  await expect(page).toHaveURL('/?wear=ring-10-gold_wrist-0-gold')
})
