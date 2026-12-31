import type { ReactNode } from 'react'
import { useTexts } from '../i18n/texts'
import { JewelryFitting } from '../jewelry/JewelryFitting'
import type { Placement } from '../jewelry/placement'

interface StartScreenProps {
  header: ReactNode
  placements: Placement[]
  onPlacementsChange: (placements: Placement[]) => void
  onStart: () => void
}

/** Choosing the jewelry before the camera is opened. */
export function StartScreen({ header, placements, onPlacementsChange, onStart }: StartScreenProps) {
  const texts = useTexts()

  return (
    <>
      {header}
      <main className="start-screen">
        <div className="start-intro">
          <h1 className="start-title">{texts.startTitle}</h1>
          <p className="start-text">{texts.startText}</p>
        </div>
        <JewelryFitting placements={placements} onChange={onPlacementsChange} size="large" />
        <div className="start-action">
          <button className="primary-btn" onClick={onStart}>
            {texts.openCamera}
          </button>
          <p className="start-note">{texts.privacyNote}</p>
        </div>
      </main>
    </>
  )
}
