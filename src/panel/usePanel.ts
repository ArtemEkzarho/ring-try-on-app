import { useLayoutEffect, useRef, type MouseEvent, type PointerEvent, type RefObject } from 'react'

// The same as the panel's own movement in the styles
const GLIDE = { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' }

// A finger moves this far before it is a swipe and not a tap, in pixels
const SWIPE_START = 10
// A quick flick moves the panel all the way, a slow swipe has to cover this share of it
const FLICK_SPEED = 0.4 // pixels per millisecond
const ENOUGH_PROGRESS = 0.4
// The speed is measured over the end of the swipe, in milliseconds
const SPEED_WINDOW = 80

/** Lets an element glide from where it was to where it is now. */
function glide(element: HTMLElement, start: DOMRect) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const end = element.getBoundingClientRect()
  const x = start.left + start.width / 2 - (end.left + end.width / 2)
  const y = start.top + start.height / 2 - (end.top + end.height / 2)
  element.animate(
    { translate: [`${x}px ${y}px`, '0px 0px'], scale: [start.width / end.width, 1] },
    GLIDE
  )
}

interface Swipe {
  pointerId: number
  x: number
  y: number
  /** Known once the finger has moved enough */
  drag: Drag | null
}

interface Drag {
  isSideways: boolean
  /** How far the panel can move, in pixels */
  range: number
  /** What the video has to do on the way: move by this many pixels and grow this many times */
  stageShift: number
  stageScale: number
  progress: number
  trail: Array<{ time: number; distance: number }>
}

interface PanelOptions {
  panelRef: RefObject<HTMLElement | null>
  /** The video, which fills the place left by the panel */
  stageRef: RefObject<HTMLElement | null>
  isVisible: boolean
  onChange: (isVisible: boolean) => void
}

/**
 * Shows and hides the panel, on a button or with a swipe that the panel follows.
 * The layout changes only at the end and at once, so the 3D scene is resized a single time;
 * until then, and while things glide to their new places, they are only moved and scaled.
 */
export function usePanel({ panelRef, stageRef, isVisible, onChange }: PanelOptions) {
  const swipeRef = useRef<Swipe | null>(null)
  const wasSwipedRef = useRef(false)
  const glideStartRef = useRef<DOMRect | null>(null)

  useLayoutEffect(() => {
    if (stageRef.current && glideStartRef.current) glide(stageRef.current, glideStartRef.current)
    glideStartRef.current = null
  }, [stageRef, isVisible])

  const toggle = () => {
    glideStartRef.current = stageRef.current?.getBoundingClientRect() ?? null
    onChange(!isVisible)
  }

  const startDrag = (root: HTMLElement, isSideways: boolean): Drag | null => {
    const panel = panelRef.current
    const stage = stageRef.current
    const view = stage?.parentElement
    if (!panel || !stage || !view) return null

    const panelSize = isSideways ? panel.offsetWidth : panel.offsetHeight
    const rootBox = root.getBoundingClientRect()
    const panelBox = panel.getBoundingClientRect()
    const hiddenPart = isSideways
      ? panelBox.right - rootBox.right
      : panelBox.bottom - rootBox.bottom

    // The view of the camera grows by the size of the panel or gives it back
    const growth = isVisible ? panelSize : -panelSize
    const width = view.clientWidth + (isSideways ? growth : 0)
    const height = view.clientHeight + (isSideways ? 0 : growth)
    const aspect = stage.offsetWidth / stage.offsetHeight
    return {
      isSideways,
      range: isVisible ? panelSize : hiddenPart,
      stageShift: growth / 2,
      stageScale: Math.max(width, height * aspect) / stage.offsetWidth,
      progress: 0,
      trail: [],
    }
  }

  const showProgress = ({ isSideways, range, stageShift, stageScale, progress }: Drag) => {
    const move = (distance: number) => (isSideways ? `${distance}px 0px` : `0px ${distance}px`)
    if (panelRef.current) {
      panelRef.current.dataset.dragged = ''
      panelRef.current.style.translate = move((isVisible ? range : -range) * progress)
    }
    if (stageRef.current) {
      stageRef.current.style.translate = move(stageShift * progress)
      stageRef.current.style.scale = `${1 + (stageScale - 1) * progress}`
    }
  }

  const finishSwipe = (isCompleted: boolean) => {
    const drag = swipeRef.current?.drag
    swipeRef.current = null
    const stage = stageRef.current
    if (!drag || !stage) return

    const stageBox = stage.getBoundingClientRect()
    if (isCompleted) toggle()
    if (panelRef.current) {
      delete panelRef.current.dataset.dragged
      panelRef.current.style.translate = ''
    }
    stage.style.translate = ''
    stage.style.scale = ''
    if (!isCompleted) glide(stage, stageBox)
  }

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    wasSwipedRef.current = false
    // A second finger means zooming
    if (!event.isPrimary) return finishSwipe(false)
    // Sliders are dragged themselves
    const target = event.target as Element
    if (event.button !== 0 || target.closest('input[type="range"], dialog, .site-header')) return
    swipeRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      drag: null,
    }
  }

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const swipe = swipeRef.current
    if (!swipe || !panelRef.current || event.pointerId !== swipe.pointerId) return

    const x = event.clientX - swipe.x
    const y = event.clientY - swipe.y
    const isSideways =
      getComputedStyle(panelRef.current).getPropertyValue('--panel-side').trim() === 'right'
    const [along, across] = isSideways ? [x, y] : [y, x]
    // Down or to the right hides the panel, the opposite brings it back
    const distance = isVisible ? along : -along

    if (!swipe.drag) {
      if (Math.hypot(x, y) < SWIPE_START) return
      const drag = distance > Math.abs(across) ? startDrag(event.currentTarget, isSideways) : null
      if (!drag) {
        swipeRef.current = null
        return
      }
      swipe.drag = drag
      wasSwipedRef.current = true
      event.currentTarget.setPointerCapture(event.pointerId)
    }

    const { drag } = swipe
    drag.progress = Math.min(Math.max((distance - SWIPE_START) / drag.range, 0), 1)
    drag.trail = [
      ...drag.trail.filter(({ time }) => event.timeStamp - time < SPEED_WINDOW),
      { time: event.timeStamp, distance },
    ]
    showProgress(drag)
  }

  const handlePointerUp = (event: PointerEvent<HTMLElement>) => {
    const swipe = swipeRef.current
    if (!swipe || event.pointerId !== swipe.pointerId) return

    const { progress = 0, trail = [] } = swipe.drag ?? {}
    // A finger that rested before it was lifted has no recent moves and so no speed
    const recent = trail.filter(({ time }) => event.timeStamp - time < SPEED_WINDOW)
    const [first, last] = [recent.at(0), recent.at(-1)]
    const speed =
      first && last && last.time > first.time
        ? (last.distance - first.distance) / (last.time - first.time)
        : 0
    finishSwipe(speed > FLICK_SPEED || (progress > ENOUGH_PROGRESS && speed > -FLICK_SPEED))
  }

  const swipeHandlers = {
    onPointerDown: handlePointerDown,
    onPointerMove: handlePointerMove,
    onPointerUp: handlePointerUp,
    onPointerCancel: () => finishSwipe(false),
    // A swipe that started on a button must not press it
    onClickCapture: (event: MouseEvent) => {
      if (!wasSwipedRef.current) return
      wasSwipedRef.current = false
      event.preventDefault()
      event.stopPropagation()
    },
  }

  return { toggle, swipeHandlers }
}
