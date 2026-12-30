import type { Hand } from './jewelryTransform'
import { NEUTRAL_LIGHT, type Light } from './light'

/**
 * The latest detected hand and the light it is in. Lives outside React state, because they change with every video
 * frame and only the 3D scene has to follow it.
 */
export function createHandStore() {
  let hand: Hand | null = null
  let light: Light = NEUTRAL_LIGHT
  const listeners = new Set<() => void>()

  return {
    get: () => hand,
    set: (next: Hand | null) => {
      hand = next
      listeners.forEach((listener) => listener())
    },
    getLight: () => light,
    /** Listeners aren't told: the light is only seen on a hand, which comes with every frame */
    setLight: (next: Light) => {
      light = next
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
