import { describe, expect, it } from 'vitest'
import { adjustSelected, getSelected, startFitting, toggleSpot, type Fitting } from './fitting'
import { createPlacement, type Spot } from './placement'

const getSpots = ({ placements }: Fitting) => placements.map(({ spot }) => spot)
const wear = (...spots: Spot[]) => startFitting(spots.map((spot) => createPlacement(spot)))

describe('fitting jewelry', () => {
  it('selects the last piece to begin with', () => {
    expect(getSelected(wear('ring', 'wrist'))?.spot).toBe('wrist')
    expect(getSelected(wear())).toBeUndefined()
  })

  it('puts a piece on and selects it', () => {
    const fitting = toggleSpot(wear('ring'), 'thumb')
    expect(getSpots(fitting)).toEqual(['ring', 'thumb'])
    expect(getSelected(fitting)?.spot).toBe('thumb')
  })

  it('makes a new piece of the same metal as the selected one', () => {
    const golden = adjustSelected(wear('ring'), { metal: 'gold' })
    expect(getSelected(toggleSpot(golden, 'thumb'))?.metal).toBe('gold')
  })

  it('selects another piece when the selected one is taken off', () => {
    const fitting = toggleSpot(wear('ring', 'thumb', 'wrist'), 'wrist')
    expect(getSpots(fitting)).toEqual(['ring', 'thumb'])
    expect(getSelected(fitting)?.spot).toBe('thumb')
  })

  it('keeps the selection when another piece is taken off', () => {
    const fitting: Fitting = { ...wear('ring', 'thumb', 'wrist'), selectedSpot: 'ring' }
    expect(getSelected(toggleSpot(fitting, 'thumb'))?.spot).toBe('ring')
  })

  it('selects nothing when everything is taken off', () => {
    const fitting = toggleSpot(wear('ring'), 'ring')
    expect(getSpots(fitting)).toEqual([])
    expect(getSelected(fitting)).toBeUndefined()
  })

  it('puts a piece on again the way it was worn', () => {
    const details = { position: 0.6, turn: -90, isFlipped: true, metal: 'rose' } as const
    const worn = adjustSelected(wear('ring', 'wrist'), details)
    const again = toggleSpot(toggleSpot(worn, 'wrist'), 'wrist')
    expect(getSelected(again)).toEqual({ spot: 'wrist', ...details })
  })

  it('adjusts only the selected piece', () => {
    const { placements } = adjustSelected(wear('ring', 'thumb'), { position: 0.9 })
    expect(placements).toEqual([
      createPlacement('ring'),
      { ...createPlacement('thumb'), position: 0.9 },
    ])
  })
})
