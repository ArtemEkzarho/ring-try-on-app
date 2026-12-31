interface PanelDragOptions {
  /** The screen the panel hides behind the edge of */
  screen: HTMLElement
  /** Gets the place of the panel */
  view: HTMLElement
  /** Fills the view and is cut off by it */
  stage: HTMLElement
  panel: HTMLElement
  isSideways: boolean
  /** Whether the panel is on the screen when the drag starts */
  isVisible: boolean
}

/**
 * Moves the panel by hand, and the video with it, as if the view was already changing its size.
 * Everything is measured once at the start, so following the finger needs no layout.
 */
export function startPanelDrag({
  screen,
  view,
  stage,
  panel,
  isSideways,
  isVisible,
}: PanelDragOptions) {
  const panelSize = isSideways ? panel.offsetWidth : panel.offsetHeight
  const screenBox = screen.getBoundingClientRect()
  const panelBox = panel.getBoundingClientRect()
  const hiddenPart = isSideways
    ? panelBox.right - screenBox.right
    : panelBox.bottom - screenBox.bottom

  // The view of the camera grows by the size of the panel or gives it back
  const growth = isVisible ? panelSize : -panelSize
  const width = view.clientWidth + (isSideways ? growth : 0)
  const height = view.clientHeight + (isSideways ? 0 : growth)
  const aspect = stage.offsetWidth / stage.offsetHeight
  const stageScale = Math.max(width, height * aspect) / stage.offsetWidth

  /** How far the panel can move, in pixels */
  const range = isVisible ? panelSize : hiddenPart
  const move = (distance: number) => (isSideways ? `${distance}px 0px` : `0px ${distance}px`)

  return {
    range,
    /** progress: 0 = where the drag started, 1 = all the way */
    show(progress: number) {
      panel.dataset.dragged = ''
      panel.style.translate = move((isVisible ? range : -range) * progress)
      stage.style.translate = move((growth / 2) * progress)
      stage.style.scale = `${1 + (stageScale - 1) * progress}`
    },
    /** Gives both back to the styles and tells where the video was let go. */
    release() {
      const stageBox = stage.getBoundingClientRect()
      delete panel.dataset.dragged
      panel.style.translate = ''
      stage.style.translate = ''
      stage.style.scale = ''
      return stageBox
    },
  }
}

export type PanelDrag = ReturnType<typeof startPanelDrag>
