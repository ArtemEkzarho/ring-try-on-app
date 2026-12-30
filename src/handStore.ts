import type { Landmark } from './ringTransform'

/**
 * The latest detected hand. Lives outside React state, because it changes with every video
 * frame and only the 3D scene has to follow it.
 */
export function createHandStore() {
  let landmarks: Landmark[] | null = null
  const listeners = new Set<() => void>()

  return {
    get: () => landmarks,
    set: (next: Landmark[] | null) => {
      landmarks = next
      listeners.forEach((listener) => listener())
    },
    subscribe: (listener: () => void) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}

export type HandStore = ReturnType<typeof createHandStore>
