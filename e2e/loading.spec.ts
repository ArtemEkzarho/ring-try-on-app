import { expect, test } from './tryOn'

test('shows what is still loading', async ({ page, tryOn }) => {
  let finishLoading = () => {}
  const loading = new Promise<void>((resolve) => (finishLoading = resolve))
  await page.route(/\.(task|glb)/, async (route) => {
    await loading
    await route.continue()
  })

  await tryOn.open()
  await tryOn.startCamera()
  await expect(tryOn.loadingSteps).toHaveCount(3)
  const finished = page.locator('.loading-step.is-done')
  await expect(finished).toHaveCount(1)
  await expect(finished).toContainText('Camera')

  finishLoading()
  await tryOn.waitForHand()
  await expect(tryOn.loadingSteps).toHaveCount(0)
})

test('closes the camera and opens it again', async ({ tryOn }) => {
  await tryOn.openCamera()
  await tryOn.button('Close camera').click()
  await tryOn.startCamera()
  await tryOn.waitForHand()
})

test('keeps tracking after the camera is flipped', async ({ tryOn }) => {
  await tryOn.openCamera()
  await tryOn.button('Flip camera').click()
  await tryOn.waitForHand()
})

test('asks for a hand and takes no photos without one', async ({ page, tryOn }) => {
  await page.addInitScript(() => {
    navigator.mediaDevices.getUserMedia = async () => {
      const wall = Object.assign(document.createElement('canvas'), { width: 1280, height: 720 })
      const context = wall.getContext('2d')!
      setInterval(() => {
        context.fillStyle = '#b0b0b0'
        context.fillRect(0, 0, wall.width, wall.height)
      }, 40)
      return wall.captureStream()
    }
  })
  await tryOn.open()
  await tryOn.startCamera()
  await expect(page.getByText('Show your hand to the camera')).toBeVisible()
  await expect(tryOn.shutter).toBeDisabled()
  await tryOn.spot('Wrist').click()
  await expect(page.getByText('Show your hand and wrist to the camera')).toBeVisible()
})

test.describe('when something fails', () => {
  test.use({ allowsErrors: true })

  test('explains how to allow the camera', async ({ page, tryOn }) => {
    await page.addInitScript(() => {
      navigator.mediaDevices.getUserMedia = () =>
        Promise.reject(new DOMException('Denied', 'NotAllowedError'))
    })
    await tryOn.open()
    await tryOn.startCamera()
    await expect(page.getByRole('alert')).toContainText('Allow camera access')
  })

  test('loads hand tracking on the second try', async ({ page, tryOn }) => {
    await page.route(/\.task/, (route) => route.abort())
    await tryOn.open()
    await tryOn.startCamera()
    await expect(page.getByRole('alert')).toContainText('Hand tracking didn’t load')

    await page.unroute(/\.task/)
    await tryOn.button('Try again').click()
    await tryOn.waitForHand()
  })

  test('offers to reload when the jewelry is missing', async ({ page, tryOn }) => {
    await page.route(/\.glb/, (route) => route.abort())
    await tryOn.open()
    await tryOn.startCamera()
    await expect(page.getByRole('alert')).toContainText('The jewelry didn’t load')
    await expect(tryOn.button('Reload page')).toBeVisible()
  })
})
