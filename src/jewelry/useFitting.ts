import { useState } from 'react'
import { adjustSelected, getSelected, startFitting, toggleSpot, type Fitting } from './fitting'
import type { Placement, Spot } from './placement'

/** Changes what is worn. The jewelry itself is kept by the caller, the rest is remembered here. */
export function useFitting(placements: Placement[], onChange: (placements: Placement[]) => void) {
  const [memory, setMemory] = useState(() => startFitting(placements))
  const fitting: Fitting = { ...memory, placements }

  const update = (next: Fitting) => {
    setMemory(next)
    onChange(next.placements)
  }

  return {
    placements,
    selected: getSelected(fitting),
    toggle: (spot: Spot) => update(toggleSpot(fitting, spot)),
    adjust: (change: Parameters<typeof adjustSelected>[1]) =>
      update(adjustSelected(fitting, change)),
  }
}

export type FittingControls = ReturnType<typeof useFitting>
