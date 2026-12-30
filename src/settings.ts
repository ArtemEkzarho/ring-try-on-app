import { createPlacement, SPOTS, type Placement } from './placement'

export type Metal = 'silver' | 'gold'
export type FacingMode = 'user' | 'environment'

export interface Settings {
  /** All pieces are made of the same metal */
  metal: Metal
  placements: Placement[]
  isJewelryVisible: boolean
  arePointsVisible: boolean
  /** The camera to ask for; devices with a single camera open that one anyway */
  camera: FacingMode
}

export const DEFAULT_SETTINGS: Settings = {
  metal: 'silver',
  placements: [createPlacement('ring')],
  isJewelryVisible: true,
  arePointsVisible: false,
  // People point the back camera at their hand
  camera: 'environment',
}

const NOTHING_WORN = 'none'

// "index-52.5-flipped": the spot, the position in percent and, if flipped, a note about it.
// Joined with characters that stay readable in a link.
const writePlacements = (placements: Placement[]) =>
  placements
    .map(({ spot, position, isFlipped }) => {
      const percent = Math.round(position * 1000) / 10
      return `${spot}-${percent}${isFlipped ? '-flipped' : ''}`
    })
    .join('_') || NOTHING_WORN

// Links get edited and cut off by hand, so everything readable is kept
function readPlacements(value: string | null): Placement[] {
  if (value === null) return DEFAULT_SETTINGS.placements
  if (value === NOTHING_WORN) return []

  const placements: Placement[] = []
  for (const piece of value.split('_')) {
    const [name, percent, note] = piece.split('-')
    const spot = SPOTS.find((known) => known === name)
    if (!spot || placements.some((placement) => placement.spot === spot)) continue

    const placement = createPlacement(spot)
    const position = percent ? Number(percent) / 100 : NaN
    if (Number.isFinite(position)) placement.position = Math.min(Math.max(position, 0), 1)
    placement.isFlipped = note === 'flipped'
    placements.push(placement)
  }
  return placements.length > 0 ? placements : DEFAULT_SETTINGS.placements
}

/** Reads the settings from the query string of a link. */
export function readSettings(search: string): Settings {
  const params = new URLSearchParams(search)
  return {
    metal: params.get('metal') === 'gold' ? 'gold' : 'silver',
    placements: readPlacements(params.get('wear')),
    isJewelryVisible: params.get('jewelry') !== 'hidden',
    arePointsVisible: params.get('points') === 'shown',
    camera: params.get('camera') === 'front' ? 'user' : 'environment',
  }
}

/** Puts the settings into a query string. Defaults are left out to keep the link short. */
export function writeSettings(search: string, settings: Settings): string {
  const params = new URLSearchParams(search)
  const write = (name: string, value: string, isDefault: boolean) => {
    if (isDefault) params.delete(name)
    else params.set(name, value)
  }

  const wear = writePlacements(settings.placements)
  write('wear', wear, wear === writePlacements(DEFAULT_SETTINGS.placements))
  write('metal', settings.metal, settings.metal === DEFAULT_SETTINGS.metal)
  write('jewelry', 'hidden', settings.isJewelryVisible)
  write('points', 'shown', !settings.arePointsVisible)
  write('camera', 'front', settings.camera === DEFAULT_SETTINGS.camera)

  const query = params.toString()
  return query && `?${query}`
}
