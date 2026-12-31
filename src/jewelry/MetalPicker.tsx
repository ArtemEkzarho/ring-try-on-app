import { useTexts } from '../i18n/texts'
import { METALS, type Metal } from './placement'

interface MetalPickerProps {
  /** What the metal is chosen for, read out by screen readers */
  pieceName: string
  metal: Metal
  onChange: (metal: Metal) => void
}

export function MetalPicker({ pieceName, metal, onChange }: MetalPickerProps) {
  const texts = useTexts()

  return (
    <fieldset className="metal-picker">
      <legend className="visually-hidden">
        {texts.metal}: {pieceName}
      </legend>
      {METALS.map((id) => (
        <label key={id} className={`metal-option metal-${id}`} title={texts.metals[id]}>
          <input
            type="radio"
            name="metal"
            className="visually-hidden"
            aria-label={texts.metals[id]}
            checked={id === metal}
            onChange={() => onChange(id)}
          />
          <span className="metal-swatch" />
        </label>
      ))}
    </fieldset>
  )
}
