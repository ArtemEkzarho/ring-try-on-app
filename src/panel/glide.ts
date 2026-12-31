// The same as the panel's own movement in the styles
const GLIDE = { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' }

/** Lets an element glide from where it was to where it is now. */
export function glide(element: HTMLElement, start: DOMRect) {
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const end = element.getBoundingClientRect()
  const x = start.left + start.width / 2 - (end.left + end.width / 2)
  const y = start.top + start.height / 2 - (end.top + end.height / 2)
  element.animate(
    { translate: [`${x}px ${y}px`, '0px 0px'], scale: [start.width / end.width, 1] },
    GLIDE
  )
}
