import { useLayoutEffect, useRef } from 'react'

// The same as the panel's own movement in the styles
const GLIDE = { duration: 280, easing: 'cubic-bezier(0.2, 0.8, 0.3, 1)' }

/**
 * Lets an element glide to its new place and size when `trigger` changes. The layout itself
 * changes at once, so the 3D scene inside is resized only a single time.
 * Call the returned function just before the change.
 */
export function useGlide<T extends HTMLElement>(ref: React.RefObject<T | null>, trigger: unknown) {
  const startRef = useRef<DOMRect | null>(null)

  useLayoutEffect(() => {
    const element = ref.current
    const start = startRef.current
    startRef.current = null
    if (!element || !start) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const end = element.getBoundingClientRect()
    const x = start.left + start.width / 2 - (end.left + end.width / 2)
    const y = start.top + start.height / 2 - (end.top + end.height / 2)
    element.animate(
      { translate: [`${x}px ${y}px`, '0px 0px'], scale: [start.width / end.width, 1] },
      GLIDE
    )
  }, [ref, trigger])

  return () => {
    startRef.current = ref.current?.getBoundingClientRect() ?? null
  }
}
