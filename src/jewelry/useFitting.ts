import { useState } from 'react'
import {
  adjustSelected,
  getSelected,
  startFitting,
  toggleSpot,
  type Adjustment,
  type Fitting,
} from './fitting'
import type { Placement, Spot } from './placement'

/** Changes what is worn. The jewelry itself is kept by the caller, the rest is remembered here. */
export function useFitting(placements: Placement[], onChange: (placements: Placement[]) => void) {
  const [{ selectedSpot, takenOff }, setMemory] = useState<Omit<Fitting, 'placements'>>(() =>
    startFitting(placements)
  )
  const fitting = { placements, selectedSpot, takenOff }

  const update = ({ placements, ...memory }: Fitting) => {
    setMemory(memory)
    onChange(placements)
  }

  return {
    placements,
    selected: getSelected(fitting),
    toggle: (spot: Spot) => update(toggleSpot(fitting, spot)),
    adjust: (change: Adjustment) => update(adjustSelected(fitting, change)),
  }
}

export type FittingControls = ReturnType<typeof useFitting>
