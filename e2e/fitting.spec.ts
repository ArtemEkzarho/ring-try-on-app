import { expect, test, type TryOn } from './tryOn'

test('puts jewelry on and takes it off with a tap', async ({ page, tryOn }) => {
  await tryOn.open()
  await expect(tryOn.worn).toHaveCount(1)
  for (const spot of ['Thumb', 'Index finger', 'Middle finger', 'Pinky', 'Wrist'] as const) {
    await tryOn.spot(spot).click()
  }
  await expect(tryOn.worn).toHaveCount(6)
  await expect(tryOn.button('Flip bracelet on the wrist')).toBeVisible()

  await tryOn.spot('Wrist').click()
  await expect(tryOn.worn).toHaveCount(5)
  await expect(tryOn.spot('Wrist')).toHaveAttribute('aria-pressed', 'false')

  for (const spot of ['Thumb', 'Index finger', 'Middle finger', 'Pinky', 'Ring finger'] as const) {
    await tryOn.spot(spot).click()
  }
  await expect(tryOn.worn).toHaveCount(0)
  await expect(page.getByText('Tap a finger or the wrist to add jewelry')).toBeVisible()
})

test('remembers how a piece was worn when it is put on again', async ({ tryOn }) => {
  await tryOn.open()
  await tryOn.spot('Wrist').click()
  await tryOn.position.fill('0.6')
  await tryOn.chooseMetal('Rose gold')
  await tryOn.spot('Wrist').click()
  await tryOn.spot('Wrist').click()
  await expect(tryOn.position).toHaveValue('0.6')
  await expect(tryOn.metal('Rose gold')).toBeChecked()
})

test('remembers pieces and the selection when the camera opens and closes', async ({ tryOn }) => {
  await tryOn.open('wear=ring-10_wrist-60-rose_thumb-10')
  await tryOn.spot('Wrist').click()
  await tryOn.spot('Thumb').click()
  await tryOn.spot('Thumb').click()
  await tryOn.spot('Pinky').click()
  await tryOn.spot('Pinky').click()
  await expect(tryOn.spot('Thumb')).toHaveAttribute('aria-current', 'true')

  await tryOn.startCamera()
  await tryOn.waitForHand()
  await expect(tryOn.spot('Thumb')).toHaveAttribute('aria-current', 'true')
  await tryOn.spot('Wrist').click()
  await expect(tryOn.position).toHaveValue('0.6')
  await expect(tryOn.metal('Rose gold')).toBeChecked()

  await tryOn.position.fill('0.8')
  await tryOn.spot('Wrist').click()
  await tryOn.button('Close camera').click()
  await tryOn.spot('Wrist').click()
  await expect(tryOn.position).toHaveValue('0.8')
})

test('adjusts every piece on its own', async ({ tryOn }) => {
  await tryOn.open('wear=ring-10_thumb-90_index-50')
  await tryOn.button('Flip ring on the index finger').click()
  await expect(tryOn.button('Flip ring on the index finger')).toHaveAttribute(
    'aria-pressed',
    'true'
  )

  // Taking off the selected piece selects the one put on before it
  await tryOn.spot('Index finger').click()
  await expect(tryOn.spot('Thumb')).toHaveAttribute('aria-current', 'true')
  await expect(tryOn.position).toHaveValue('0.9')
  await expect(tryOn.button('Flip ring on the thumb')).toHaveAttribute('aria-pressed', 'false')

  // Taking off another one leaves the selection alone
  await tryOn.spot('Ring finger').click()
  await expect(tryOn.spot('Thumb')).toHaveAttribute('aria-current', 'true')
  await expect(tryOn.worn).toHaveCount(1)
})

test('gives a new piece the metal of the selected one', async ({ tryOn }) => {
  await tryOn.open()
  await tryOn.chooseMetal('Gold')
  await tryOn.spot('Wrist').click()
  await expect(tryOn.metal('Gold')).toBeChecked()
})

/** The jewelry as it is drawn, small enough to compare. */
const getDrawing = ({ jewelryCanvas }: TryOn) =>
  jewelryCanvas.evaluate((canvas) => {
    const copy = Object.assign(document.createElement('canvas'), { width: 300, height: 170 })
    const context = copy.getContext('2d')!
    context.drawImage(canvas as HTMLCanvasElement, 0, 0, copy.width, copy.height)
    return [...context.getImageData(0, 0, copy.width, copy.height).data]
  })

const countChanges = (before: number[], after: number[]) =>
  before.filter((value, i) => Math.abs(value - after[i]) > 60).length

test('draws the ring from another side when it is turned', async ({ page, tryOn }) => {
  await page.setViewportSize({ width: 1280, height: 800 })
  await tryOn.openCamera('wear=index-10')
  const first = await getDrawing(tryOn)
  await page.waitForTimeout(400)
  const second = await getDrawing(tryOn)
  await tryOn.turn.fill('90')
  await page.waitForTimeout(900)
  const turned = await getDrawing(tryOn)

  // The hand in the video moves a little by itself
  expect(countChanges(second, turned)).toBeGreaterThan(3 * countChanges(first, second) + 50)
})

test('starts with nothing worn and adds a ring later', async ({ tryOn }) => {
  await tryOn.openCamera('wear=none')
  const empty = await getDrawing(tryOn)
  expect(empty.every((value) => value === 0)).toBe(true)
  await tryOn.spot('Thumb').click()
  await expect.poll(async () => (await getDrawing(tryOn)).some((value) => value > 100)).toBe(true)
})
