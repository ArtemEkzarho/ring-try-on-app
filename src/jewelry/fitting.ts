import { createPlacement, type Placement, type Spot } from './placement'

/** What is worn, and what the fitting remembers besides that */
export interface Fitting {
  placements: Placement[]
  /** The piece the controls belong to */
  selectedSpot: Spot | undefined
  /** Put on again, a piece looks the same, so two taps select it without losing anything */
  takenOff: Partial<Record<Spot, Placement>>
}

/** What can be changed about a worn piece */
export type Adjustment = Partial<Omit<Placement, 'spot'>>

export const startFitting = (placements: Placement[]): Fitting => ({
  placements,
  selectedSpot: placements.at(-1)?.spot,
  takenOff: {},
})

export const getSelected = ({ placements, selectedSpot }: Fitting) =>
  placements.find(({ spot }) => spot === selectedSpot)

/** Takes a piece off or puts one on. */
export function toggleSpot(fitting: Fitting, spot: Spot): Fitting {
  const { placements, selectedSpot, takenOff } = fitting
  const worn = placements.find((placement) => placement.spot === spot)

  if (worn) {
    const remaining = placements.filter((placement) => placement !== worn)
    return {
      placements: remaining,
      selectedSpot: spot === selectedSpot ? remaining.at(-1)?.spot : selectedSpot,
      takenOff: { ...takenOff, [spot]: worn },
    }
  }

  // Most people match their metals
  const added = takenOff[spot] ?? createPlacement(spot, getSelected(fitting)?.metal)
  return { ...fitting, placements: [...placements, added], selectedSpot: spot }
}

export const adjustSelected = (fitting: Fitting, change: Adjustment): Fitting => ({
  ...fitting,
  placements: fitting.placements.map((placement) =>
    placement.spot === fitting.selectedSpot ? { ...placement, ...change } : placement
  ),
})
