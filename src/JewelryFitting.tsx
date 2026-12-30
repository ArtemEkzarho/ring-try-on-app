import { useState, type CSSProperties } from 'react'
import { createPlacement, locateOnFinger, SPOTS, type Placement, type Spot } from './placement'

const SPOT_NAMES: Record<Spot, { label: string; fullName: string }> = {
  thumb: { label: 'Thumb', fullName: 'Thumb' },
  index: { label: 'Index', fullName: 'Index finger' },
  middle: { label: 'Middle', fullName: 'Middle finger' },
  ring: { label: 'Ring', fullName: 'Ring finger' },
  pinky: { label: 'Pinky', fullName: 'Pinky' },
  wrist: { label: 'Wrist', fullName: 'Wrist' },
}

// Where the band is on the drawn finger or arm, 0 = bottom, 1 = top
const getHeight = ({ spot, position }: Placement) => {
  // The arm is drawn with the hand above it, so moving away from the hand means moving down
  if (spot === 'wrist') return 0.8 - 0.6 * position
  const { phalanx, phalanxCount, along } = locateOnFinger(spot, position)
  return (phalanx + along) / phalanxCount
}

const describePosition = ({ spot, position }: Placement) => {
  if (spot === 'wrist') return `${Math.round(position * 100)}% up the arm`
  const { phalanx, phalanxCount } = locateOnFinger(spot, position)
  return `Phalanx ${phalanx + 1} of ${phalanxCount}, counting from the palm`
}

interface JewelryFittingProps {
  placements: Placement[]
  onChange: (placements: Placement[]) => void
  size: 'large' | 'compact'
}

/** Fingers and a wrist to put jewelry on, and controls for the selected piece. */
export function JewelryFitting({ placements, onChange, size }: JewelryFittingProps) {
  const [selectedSpot, setSelectedSpot] = useState(placements.at(-1)?.spot)
  const selected = placements.find(({ spot }) => spot === selectedSpot)
  const selectedName = selectedSpot && SPOT_NAMES[selectedSpot].fullName
  const piece = selectedSpot === 'wrist' ? 'bracelet' : 'ring'

  const selectSpot = (spot: Spot) => {
    setSelectedSpot(spot)
    if (!placements.some((placement) => placement.spot === spot)) {
      onChange([...placements, createPlacement(spot)])
    }
  }

  const updateSelected = (change: Partial<Placement>) =>
    onChange(
      placements.map((placement) =>
        placement.spot === selectedSpot ? { ...placement, ...change } : placement
      )
    )

  const removeSelected = () => {
    const remaining = placements.filter(({ spot }) => spot !== selectedSpot)
    onChange(remaining)
    setSelectedSpot(remaining.at(-1)?.spot)
  }

  return (
    <div className={`fitting fitting-${size}`}>
      <div className="spots" role="group" aria-label="Where to wear jewelry">
        {SPOTS.map((id) => {
          const { label, fullName } = SPOT_NAMES[id]
          const placement = placements.find(({ spot }) => spot === id)
          const height = getHeight(placement ?? createPlacement(id))
          return (
            <button
              key={id}
              className={`spot spot-${id}`}
              aria-label={fullName}
              aria-pressed={placement !== undefined}
              aria-current={placement !== undefined && id === selectedSpot}
              style={{ '--band-height': height } as CSSProperties}
              onClick={() => selectSpot(id)}
            >
              <span className="spot-shape" />
              <span className="spot-label">{label}</span>
            </button>
          )
        })}
      </div>

      <div className="adjust">
        {selected ? (
          <>
            <input
              type="range"
              className="position-slider"
              aria-label={`${selectedName}: ${piece} position`}
              aria-valuetext={describePosition(selected)}
              min={0}
              max={1}
              step={0.005}
              value={selected.position}
              onChange={(event) => updateSelected({ position: event.target.valueAsNumber })}
            />
            <button
              className="text-btn"
              aria-pressed={selected.isFlipped}
              onClick={() => updateSelected({ isFlipped: !selected.isFlipped })}
            >
              Flip
              <span className="visually-hidden">
                {' '}
                {piece} on {selectedName}
              </span>
            </button>
            <button className="text-btn" onClick={removeSelected}>
              Remove
              <span className="visually-hidden">
                {' '}
                {piece} from {selectedName}
              </span>
            </button>
          </>
        ) : (
          <p className="adjust-hint">Tap a finger or the wrist to add jewelry</p>
        )}
      </div>
    </div>
  )
}
