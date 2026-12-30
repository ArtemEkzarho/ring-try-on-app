import { createPlacement, METALS, SPOTS, type Metal, type Placement } from './placement'

export type Language = 'uk' | 'en'
export type FacingMode = 'user' | 'environment'

export interface Settings {
  language: Language
  placements: Placement[]
  isJewelryVisible: boolean
  arePointsVisible: boolean
  /** The camera to ask for; devices with a single camera open that one anyway */
  camera: FacingMode
}

export const DEFAULT_SETTINGS: Settings = {
  language: 'uk',
  placements: [createPlacement('ring')],
  isJewelryVisible: true,
  arePointsVisible: false,
  // People point the back camera at their hand
  camera: 'environment',
}

const NOTHING_WORN = 'none'

// "index-52.5-flipped-gold": the spot, the position in percent and notes on what is unusual.
// Joined with characters that stay readable in a link.
const writePlacements = (placements: Placement[]) =>
  placements
    .map(({ spot, metal, position, isFlipped }) => {
      const piece: Array<string | number> = [spot, Math.round(position * 1000) / 10]
      if (isFlipped) piece.push('flipped')
      if (metal !== 'silver') piece.push(metal)
      return piece.join('-')
    })
    .join('_') || NOTHING_WORN

// Links get edited and cut off by hand, so everything readable is kept
function readPlacements(value: string | null, defaultMetal: Metal): Placement[] {
  const defaults = DEFAULT_SETTINGS.placements.map((placement) => ({
    ...placement,
    metal: defaultMetal,
  }))
  if (value === null) return defaults
  if (value === NOTHING_WORN) return []

  const placements: Placement[] = []
  for (const piece of value.split('_')) {
    const [name, percent, ...notes] = piece.split('-')
    const spot = SPOTS.find((known) => known === name)
    if (!spot || placements.some((placement) => placement.spot === spot)) continue

    const metal = METALS.find((known) => notes.includes(known)) ?? defaultMetal
    const placement = createPlacement(spot, metal)
    const position = percent ? Number(percent) / 100 : NaN
    if (Number.isFinite(position)) placement.position = Math.min(Math.max(position, 0), 1)
    placement.isFlipped = notes.includes('flipped')
    placements.push(placement)
  }
  return placements.length > 0 ? placements : defaults
}

/** Reads the settings from the query string of a link. */
export function readSettings(search: string): Settings {
  const params = new URLSearchParams(search)
  // Links used to have one metal for everything; it still counts for pieces without their own
  const defaultMetal = METALS.find((known) => known === params.get('metal')) ?? 'silver'
  return {
    language: params.get('lang') === 'en' ? 'en' : 'uk',
    placements: readPlacements(params.get('wear'), defaultMetal),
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
  params.delete('metal')
  write('jewelry', 'hidden', settings.isJewelryVisible)
  write('points', 'shown', !settings.arePointsVisible)
  write('camera', 'front', settings.camera === DEFAULT_SETTINGS.camera)

  write('lang', settings.language, settings.language === DEFAULT_SETTINGS.language)

  const query = params.toString()
  return query && `?${query}`
}
