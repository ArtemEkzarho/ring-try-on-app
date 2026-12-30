import type { Finger } from './ringTransform'

const FINGERS: Array<{ id: Finger; label: string }> = [
  { id: 'thumb', label: 'Thumb' },
  { id: 'index', label: 'Index' },
  { id: 'middle', label: 'Middle' },
  { id: 'ring', label: 'Ring' },
  { id: 'pinky', label: 'Pinky' },
]

interface FingerPickerProps {
  value: Finger
  onChange: (finger: Finger) => void
  size: 'large' | 'compact'
}

/** Five fingers; the chosen one wears the gold band. */
export function FingerPicker({ value, onChange, size }: FingerPickerProps) {
  return (
    <fieldset className={`finger-picker finger-picker-${size}`}>
      <legend className="visually-hidden">Finger to wear the ring on</legend>
      {FINGERS.map(({ id, label }) => (
        <label key={id} className={`finger finger-${id}`}>
          <input
            type="radio"
            name="finger"
            className="visually-hidden"
            value={id}
            checked={value === id}
            onChange={() => onChange(id)}
          />
          <span className="finger-shape" />
          <span className="finger-label">{label}</span>
        </label>
      ))}
    </fieldset>
  )
}
