import { useState, type CSSProperties } from 'react'
import { MetalPicker } from './MetalPicker'
import { createPlacement, locateOnFinger, SPOTS, type Placement, type Spot } from './placement'
import { useTexts } from './texts'

// Where the band is on the drawn finger or arm, 0 = bottom, 1 = top
const getHeight = ({ spot, position }: Placement) => {
  // The arm is drawn with the hand above it, so moving away from the hand means moving down
  if (spot === 'wrist') return 0.8 - 0.6 * position
  const { phalanx, phalanxCount, along } = locateOnFinger(spot, position)
  return (phalanx + along) / phalanxCount
}

interface JewelryFittingProps {
  placements: Placement[]
  onChange: (placements: Placement[]) => void
  size: 'large' | 'compact'
}

/** Fingers and a wrist to put jewelry on, and controls for the selected piece. */
export function JewelryFitting({ placements, onChange, size }: JewelryFittingProps) {
  const texts = useTexts()
  const [selectedSpot, setSelectedSpot] = useState(placements.at(-1)?.spot)
  const selected = placements.find(({ spot }) => spot === selectedSpot)

  const selectSpot = (spot: Spot) => {
    setSelectedSpot(spot)
    if (!placements.some((placement) => placement.spot === spot)) {
      // Most people match their metals
      onChange([...placements, createPlacement(spot, selected?.metal)])
    }
  }

  const updateSelected = (change: Partial<Placement>) =>
    onChange(
      placements.map((placement) =>
        placement.spot === selectedSpot ? { ...placement, ...change } : placement
      )
    )

  const describePosition = ({ spot, position }: Placement) => {
    if (spot === 'wrist') return texts.upTheArm(Math.round(position * 100))
    const { phalanx, phalanxCount } = locateOnFinger(spot, position)
    return texts.onPhalanx(phalanx + 1, phalanxCount)
  }

  const removeSelected = () => {
    const remaining = placements.filter(({ spot }) => spot !== selectedSpot)
    onChange(remaining)
    setSelectedSpot(remaining.at(-1)?.spot)
  }

  return (
    <div className={`fitting fitting-${size}`}>
      <div className="spots" role="group" aria-label={texts.whereToWear}>
        {SPOTS.map((id) => {
          const placement = placements.find(({ spot }) => spot === id)
          return (
            <button
              key={id}
              className={`spot spot-${id} metal-${placement?.metal ?? 'silver'}`}
              aria-label={texts.spots[id].fullName}
              title={texts.spots[id].fullName}
              aria-pressed={placement !== undefined}
              aria-current={placement !== undefined && id === selectedSpot}
              style={
                { '--band-height': getHeight(placement ?? createPlacement(id)) } as CSSProperties
              }
              onClick={() => selectSpot(id)}
            >
              <span className="spot-shape" />
            </button>
          )
        })}
      </div>

      {selected ? (
        <div className={`adjust metal-${selected.metal}`}>
          <div className="adjust-row">
            <span className="adjust-name">{texts.spots[selected.spot].label}</span>
            <button
              className="text-btn"
              aria-pressed={selected.isFlipped}
              onClick={() => updateSelected({ isFlipped: !selected.isFlipped })}
            >
              {texts.flip}
              <span className="visually-hidden"> {texts.spots[selected.spot].piece}</span>
            </button>
            <button className="text-btn" onClick={removeSelected}>
              {texts.remove}
              <span className="visually-hidden"> {texts.spots[selected.spot].piece}</span>
            </button>
          </div>
          <div className="adjust-row">
            <input
              type="range"
              className="position-slider"
              aria-label={`${texts.position}: ${texts.spots[selected.spot].fullName}`}
              aria-valuetext={describePosition(selected)}
              min={0}
              max={1}
              step={0.005}
              value={selected.position}
              onChange={(event) => updateSelected({ position: event.target.valueAsNumber })}
            />
            <MetalPicker
              pieceName={texts.spots[selected.spot].fullName}
              metal={selected.metal}
              onChange={(metal) => updateSelected({ metal })}
            />
          </div>
        </div>
      ) : (
        <p className="adjust adjust-hint">{texts.addHint}</p>
      )}
    </div>
  )
}
