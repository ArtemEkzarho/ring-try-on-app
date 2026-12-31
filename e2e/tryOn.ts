import { test as base, expect, type Locator, type Page } from '@playwright/test'

export { expect }

export type Point = [x: number, y: number]
export type Edges = Record<'left' | 'top' | 'right' | 'bottom', number>
type Spot = 'Thumb' | 'Index finger' | 'Middle finger' | 'Ring finger' | 'Pinky' | 'Wrist'

interface SwipeOptions {
  steps?: number
  /** Milliseconds between the steps */
  pause?: number
  /** Milliseconds the finger rests before it is lifted */
  hold?: number
  /** Checks to make while the finger is still down */
  beforeRelease?: () => Promise<void>
}

/** The app as its visitor uses it. The only place that knows the class names of the page. */
export class TryOn {
  readonly page: Page
  readonly shutter: Locator
  readonly worn: Locator
  readonly position: Locator
  readonly turn: Locator
  readonly photo: Locator
  readonly loadingSteps: Locator
  readonly jewelryCanvas: Locator

  constructor(page: Page) {
    this.page = page
    this.shutter = page.getByRole('button', { name: 'Take a photo' })
    this.worn = page.locator('.spots').getByRole('button', { pressed: true })
    this.position = page.getByRole('slider', { name: /^Position/ })
    this.turn = page.getByRole('slider', { name: /^Turn/ })
    this.photo = page.getByRole('dialog', { name: 'Try-on photo' })
    this.loadingSteps = page.locator('.loading-step')
    this.jewelryCanvas = page.locator('canvas[data-engine]')
  }

  button = (name: string | RegExp) => this.page.getByRole('button', { name, exact: true })
  metal = (name: string) => this.page.getByRole('radio', { name, exact: true })
  spot = (name: Spot) => this.button(name)

  /** Chooses a metal by its visible swatch; the radio button itself is hidden behind it. */
  chooseMetal = (name: string) =>
    this.page
      .locator('.metal-option')
      .filter({ has: this.metal(name) })
      .click()

  /** Opens the start screen in English, with settings like "wear=ring-10-gold". */
  open = (settings = '') => this.page.goto(`/?lang=en&${settings}`)

  startCamera = () => this.button('Open camera').click()

  async waitForHand() {
    await expect(this.shutter).toBeEnabled()
    // The jewelry slides into its place
    await this.page.waitForTimeout(700)
  }

  async openCamera(settings?: string) {
    await this.open(settings)
    await this.startCamera()
    await this.waitForHand()
  }

  /** Waits until the panel has moved and the settings have got into the link. */
  settle = () => this.page.waitForTimeout(500)

  isPanelHidden = () =>
    this.page
      .locator('.try-on')
      .evaluate((element) => element.classList.contains('is-panel-hidden'))

  /** Edges of everything that has to line up, in whole pixels. */
  getLayout = () =>
    this.page.evaluate(() => {
      const getEdges = (selector: string): Edges => {
        const box = document.querySelector(selector)!.getBoundingClientRect()
        const [left, top] = [Math.round(box.left), Math.round(box.top)]
        const [right, bottom] = [Math.round(box.right), Math.round(box.bottom)]
        return { left, top, right, bottom }
      }
      return {
        view: getEdges('.camera-container'),
        video: getEdges('.video-stage'),
        jewelry: getEdges('canvas[data-engine]'),
        panel: getEdges('.controls'),
        tab: getEdges('.panel-tab'),
        shutter: getEdges('.shutter-btn'),
      }
    })

  /** What is cut off or has to be scrolled to, in pixels. */
  getOverflow = () =>
    this.page.evaluate(() => {
      const root = document.documentElement
      const panel = document.querySelector('.controls')
      const getRight = (element: Element) => element.getBoundingClientRect().right
      const controls = document.querySelectorAll(
        ['.language-btn', '.metal-swatch', '.slider', '.text-btn', '.tool-btn']
          .map((control) => `:is(.site-header, .adjust-row, .tools) ${control}`)
          .join()
      )
      return {
        page: Math.max(root.scrollWidth - innerWidth, root.scrollHeight - innerHeight),
        panel: panel ? panel.scrollHeight - panel.clientHeight : 0,
        controls: Math.max(
          0,
          ...[...controls].map((control) =>
            Math.floor(
              getRight(control) - getRight(control.closest('.site-header, .adjust-row, .tools')!)
            )
          )
        ),
      }
    })

  async getCenter(target: Locator): Promise<Point> {
    const box = await target.boundingBox()
    if (!box) throw new Error('Not on the screen')
    return [box.x + box.width / 2, box.y + box.height / 2]
  }

  /** Drags a finger over the screen with real touch events. */
  async swipe([x, y]: Point, [dx, dy]: Point, options: SwipeOptions = {}) {
    const { steps = 12, pause = 16, hold = 0, beforeRelease } = options
    const touch = await this.startTouch([x, y])
    for (let step = 1; step <= steps; step++) {
      await touch.moveTo([x + (dx * step) / steps, y + (dy * step) / steps])
      await this.page.waitForTimeout(pause)
    }
    await this.page.waitForTimeout(hold)
    await beforeRelease?.()
    await touch.end()
    await this.settle()
  }

  async startTouch(start: Point) {
    const session = await this.page.context().newCDPSession(this.page)
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd' | 'touchCancel', point?: Point) =>
      session.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: point ? [{ x: point[0], y: point[1] }] : [],
      })
    await send('touchStart', start)
    return {
      moveTo: (point: Point) => send('touchMove', point),
      end: () => send('touchEnd'),
      cancel: () => send('touchCancel'),
    }
  }
}

interface TryOnFixtures {
  tryOn: TryOn
  /** Set where the test breaks something on purpose */
  allowsErrors: boolean
}

export const test = base.extend<TryOnFixtures>({
  allowsErrors: [false, { option: true }],
  tryOn: async ({ page, allowsErrors }, use) => {
    const errors: string[] = []
    page.on('pageerror', ({ message }) => errors.push(message))
    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text())
    })
    // Phones have two cameras, and only then there is a button to flip them
    await page.addInitScript(() => {
      const camera = { kind: 'videoinput' } as MediaDeviceInfo
      navigator.mediaDevices.enumerateDevices = async () => [camera, camera]
    })
    await use(new TryOn(page))
    if (!allowsErrors) expect(errors).toEqual([])
  },
})
