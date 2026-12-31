import { useLayoutEffect, useRef, type MouseEvent, type PointerEvent, type RefObject } from 'react'
import { glide } from './glide'
import { startPanelDrag, type PanelDrag } from './panelDrag'
import { getProgress, isSwipeCompleted, recognizeSwipe, type Move } from './swipe'

// Swipes don't start here: sliders are dragged themselves, and an open photo covers the panel
const NOT_SWIPED = 'input[type="range"], dialog, .site-header'

/** A finger from the moment it touches the screen */
interface Touch {
  pointerId: number
  x: number
  y: number
  /** Set once the finger turns out to be swiping */
  drag: PanelDrag | null
  progress: number
  moves: Move[]
}

interface PanelOptions {
  panelRef: RefObject<HTMLElement | null>
  /** Takes the place left by the panel, and the video fills it */
  viewRef: RefObject<HTMLElement | null>
  stageRef: RefObject<HTMLElement | null>
  isVisible: boolean
  onChange: (isVisible: boolean) => void
}

/**
 * Shows and hides the panel, on a button or with a swipe that the panel follows.
 * The layout changes only at the end and at once, so the 3D scene is resized a single time;
 * until then, and while things glide to their new places, they are only moved and scaled.
 */
export function usePanel({ panelRef, viewRef, stageRef, isVisible, onChange }: PanelOptions) {
  const touchRef = useRef<Touch | null>(null)
  const wasSwipedRef = useRef(false)
  const glideStartRef = useRef<DOMRect | null>(null)

  useLayoutEffect(() => {
    if (stageRef.current && glideStartRef.current) glide(stageRef.current, glideStartRef.current)
    glideStartRef.current = null
  }, [stageRef, isVisible])

  /** stageBox: where the video glides from to its new place */
  const change = (stageBox: DOMRect | null) => {
    glideStartRef.current = stageBox
    onChange(!isVisible)
  }

  const finishSwipe = (isCompleted: boolean) => {
    const drag = touchRef.current?.drag
    touchRef.current = null
    if (!drag) return

    const stageBox = drag.release()
    if (isCompleted) change(stageBox)
    else if (stageRef.current) glide(stageRef.current, stageBox)
  }

  const handlePointerDown = (event: PointerEvent<HTMLElement>) => {
    wasSwipedRef.current = false
    // A second finger means zooming
    if (!event.isPrimary) return finishSwipe(false)
    if (event.button !== 0 || (event.target as Element).closest(NOT_SWIPED)) return
    touchRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      drag: null,
      progress: 0,
      // Counts for the speed: a busy phone reports a whole flick as a single move
      moves: [{ time: event.timeStamp, distance: 0 }],
    }
  }

  const handlePointerMove = (event: PointerEvent<HTMLElement>) => {
    const touch = touchRef.current
    const panel = panelRef.current
    const view = viewRef.current
    const stage = stageRef.current
    if (!touch || !panel || !view || !stage || event.pointerId !== touch.pointerId) return

    const x = event.clientX - touch.x
    const y = event.clientY - touch.y
    const isSideways = getComputedStyle(panel).getPropertyValue('--panel-side').trim() === 'right'
    const [along, across] = isSideways ? [x, y] : [y, x]
    // Down or to the right hides the panel, the opposite brings it back
    const distance = isVisible ? along : -along

    if (!touch.drag) {
      const meaning = recognizeSwipe(distance, across)
      if (meaning === 'other') touchRef.current = null
      if (meaning !== 'swipe') return
      const screen = event.currentTarget
      touch.drag = startPanelDrag({ screen, view, stage, panel, isSideways, isVisible })
      wasSwipedRef.current = true
      screen.setPointerCapture(event.pointerId)
    }

    touch.progress = getProgress(distance, touch.drag.range)
    touch.moves.push({ time: event.timeStamp, distance })
    touch.drag.show(touch.progress)
  }

  const handlePointerUp = (event: PointerEvent<HTMLElement>) => {
    const touch = touchRef.current
    if (!touch || event.pointerId !== touch.pointerId) return
    finishSwipe(isSwipeCompleted(touch.progress, touch.moves, event.timeStamp))
  }

  return {
    toggle: () => change(stageRef.current?.getBoundingClientRect() ?? null),
    /** For the element that takes up the whole screen */
    swipeHandlers: {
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
    },
  }
}
