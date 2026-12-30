import { useState, type CSSProperties } from 'react'
import {
  DEFAULT_RING_POSITION,
  locateOnFinger,
  type Finger,
  type RingPlacement,
} from './ringPlacement'

const FINGERS: Array<{ id: Finger; label: string; fullName: string }> = [
  { id: 'thumb', label: 'Thumb', fullName: 'Thumb' },
  { id: 'index', label: 'Index', fullName: 'Index finger' },
  { id: 'middle', label: 'Middle', fullName: 'Middle finger' },
  { id: 'ring', label: 'Ring', fullName: 'Ring finger' },
  { id: 'pinky', label: 'Pinky', fullName: 'Pinky' },
]

// Where the ring is on the drawn finger, 0 = bottom, 1 = tip
const getHeight = (placement: RingPlacement) => {
  const { phalanx, phalanxCount, along } = locateOnFinger(placement)
  return (phalanx + along) / phalanxCount
}

const describePosition = (placement: RingPlacement) => {
  const { phalanx, phalanxCount } = locateOnFinger(placement)
  return `Phalanx ${phalanx + 1} of ${phalanxCount}, counting from the palm`
}

interface RingFittingProps {
  rings: RingPlacement[]
  onChange: (rings: RingPlacement[]) => void
  size: 'large' | 'compact'
}

/** Five fingers to put rings on, and a slider that moves the selected ring along its finger. */
export function RingFitting({ rings, onChange, size }: RingFittingProps) {
  const [selectedFinger, setSelectedFinger] = useState(rings.at(-1)?.finger)
  const selectedRing = rings.find(({ finger }) => finger === selectedFinger)
  const selectedName = FINGERS.find(({ id }) => id === selectedFinger)?.fullName

  const selectFinger = (finger: Finger) => {
    setSelectedFinger(finger)
    if (!rings.some((ring) => ring.finger === finger)) {
      onChange([...rings, { finger, position: DEFAULT_RING_POSITION }])
    }
  }

  const moveRing = (position: number) =>
    onChange(rings.map((ring) => (ring.finger === selectedFinger ? { ...ring, position } : ring)))

  const removeRing = () => {
    const remaining = rings.filter(({ finger }) => finger !== selectedFinger)
    onChange(remaining)
    setSelectedFinger(remaining.at(-1)?.finger)
  }

  return (
    <div className={`ring-fitting ring-fitting-${size}`}>
      <div className="fingers" role="group" aria-label="Fingers wearing a ring">
        {FINGERS.map(({ id, label, fullName }) => {
          const ring = rings.find(({ finger }) => finger === id)
          const placement = ring ?? { finger: id, position: DEFAULT_RING_POSITION }
          return (
            <button
              key={id}
              className={`finger finger-${id}`}
              aria-label={fullName}
              aria-pressed={ring !== undefined}
              aria-current={ring !== undefined && id === selectedFinger}
              style={{ '--ring-height': getHeight(placement) } as CSSProperties}
              onClick={() => selectFinger(id)}
            >
              <span className="finger-shape" />
              <span className="finger-label">{label}</span>
            </button>
          )
        })}
      </div>

      <div className="ring-adjust">
        {selectedRing ? (
          <>
            <input
              type="range"
              className="position-slider"
              aria-label={`${selectedName}: ring position`}
              aria-valuetext={describePosition(selectedRing)}
              min={0}
              max={1}
              step={0.005}
              value={selectedRing.position}
              onChange={(event) => moveRing(event.target.valueAsNumber)}
            />
            <button className="remove-btn" onClick={removeRing}>
              Remove<span className="visually-hidden"> ring from {selectedName}</span>
            </button>
          </>
        ) : (
          <p className="ring-adjust-hint">Tap a finger to add a ring</p>
        )}
      </div>
    </div>
  )
}
