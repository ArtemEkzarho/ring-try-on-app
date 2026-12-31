import { useTexts } from '../i18n/texts'
import { METALS, type Metal } from './placement'

interface MetalPickerProps {
  /** Where the piece is worn, read out by screen readers */
  spotName: string
  metal: Metal
  onChange: (metal: Metal) => void
}

export function MetalPicker({ spotName, metal, onChange }: MetalPickerProps) {
  const texts = useTexts()

  return (
    <fieldset className="metal-picker">
      <legend className="visually-hidden">
        {texts.metal}: {spotName}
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
