import { expect, test } from './tryOn'

const SCREENS = [
  [320, 568],
  [375, 553],
  [375, 667],
  [390, 664],
  [390, 844],
  [430, 932],
  [568, 320],
  [667, 375],
  [740, 360],
  [844, 390],
  [768, 1024],
  [1280, 720],
  [1280, 800],
]
const NOTHING = { page: 0, panel: 0, controls: 0 }
// Known problem: in English, the start screen is a bit too tall for an iPhone SE
const TOO_TALL = { language: 'en', width: 375, height: 553, page: 4 }

for (const language of ['uk', 'en']) {
  test(`both screens fit without scrolling, in ${language}`, async ({ page, tryOn }) => {
    await page.goto(`/?lang=${language}&wear=ring-10-flipped-gold`)
    await page.evaluate(() => document.fonts.ready)
    for (const [width, height] of SCREENS) {
      await page.setViewportSize({ width, height })
      const isTooTall =
        language === TOO_TALL.language && width === TOO_TALL.width && height === TOO_TALL.height
      expect
        .soft(await tryOn.getOverflow(), `start, ${width}x${height}`)
        .toEqual(isTooTall ? { ...NOTHING, page: TOO_TALL.page } : NOTHING)
    }

    await page.locator('.start-action').getByRole('button').click()
    await expect(page.getByRole('slider')).toHaveCount(2)
    for (const [width, height] of SCREENS) {
      await page.setViewportSize({ width, height })
      expect.soft(await tryOn.getOverflow(), `try-on, ${width}x${height}`).toEqual(NOTHING)
    }
  })
}

test('speaks Ukrainian until another language is chosen', async ({ page, tryOn }) => {
  const root = page.locator('html')
  await page.goto('/')
  await expect(page).toHaveTitle('Примірка прикрас')
  await expect(root).toHaveAttribute('lang', 'uk')
  await expect(tryOn.button('Увімкнути камеру')).toBeVisible()

  await tryOn.button('English').click()
  await expect(page).toHaveTitle('Jewelry Try-On')
  await expect(root).toHaveAttribute('lang', 'en')
  await expect(page).toHaveURL('/?lang=en')
  await page.reload()
  await expect(tryOn.button('Open camera')).toBeVisible()

  await tryOn.button('Українська').click()
  await expect(page).toHaveURL('/')
})

test('has the letters of both languages in its own font', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => document.fonts.ready)
  const hasCyrillic = await page.evaluate(() =>
    [...document.fonts].some(
      ({ status, unicodeRange }) => status === 'loaded' && /U\+0?4/i.test(unicodeRange)
    )
  )
  expect(hasCyrillic).toBe(true)
})
