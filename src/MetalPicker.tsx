import type { Metal } from './settings'

const METALS: Array<{ id: Metal; label: string }> = [
  { id: 'silver', label: 'Silver' },
  { id: 'gold', label: 'Gold' },
]

interface MetalPickerProps {
  metal: Metal
  onChange: (metal: Metal) => void
}

export function MetalPicker({ metal, onChange }: MetalPickerProps) {
  return (
    <fieldset className="metal-picker">
      <legend className="visually-hidden">Metal</legend>
      {METALS.map(({ id, label }) => (
        <label key={id} className={`metal-option metal-${id}`}>
          <input
            type="radio"
            name="metal"
            className="visually-hidden"
            checked={id === metal}
            onChange={() => onChange(id)}
          />
          <span className="metal-swatch" />
          <span className="metal-label">{label}</span>
        </label>
      ))}
    </fieldset>
  )
}
