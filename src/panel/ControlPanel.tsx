import type { Ref } from 'react'
import { useTexts } from '../i18n/texts'
import { JewelryFitting } from '../jewelry/JewelryFitting'
import type { Settings } from '../settings/settings'
import { Icon } from '../ui/Icon'

interface ControlPanelProps {
  ref: Ref<HTMLDivElement>
  settings: Settings
  updateSettings: (change: Partial<Settings>) => void
  isJewelryReady: boolean
  isCameraOn: boolean
  /** Left out when there is no other camera */
  onSwitchCamera?: () => void
  onToggle: () => void
}

/** Everything that is adjusted during the try-on, with a tab to hide it. */
export function ControlPanel({
  ref,
  settings,
  updateSettings,
  isJewelryReady,
  isCameraOn,
  onSwitchCamera,
  onToggle,
}: ControlPanelProps) {
  const texts = useTexts()
  const { placements, isJewelryVisible, arePointsVisible, isPanelVisible } = settings
  const tabName = isPanelVisible ? texts.hidePanel : texts.showPanel

  return (
    <div ref={ref} className="controls">
      <button className="panel-tab" onClick={onToggle} aria-label={tabName} title={tabName}>
        <Icon name="chevron" />
      </button>
      <JewelryFitting
        placements={placements}
        onChange={(placements) => updateSettings({ placements })}
        size="compact"
      />
      <div className="tools">
        <button
          className="tool-btn"
          aria-pressed={isJewelryVisible}
          // Hiding the jewelry unmounts it, so let it finish loading first
          disabled={!isJewelryReady}
          onClick={() => updateSettings({ isJewelryVisible: !isJewelryVisible })}
        >
          <Icon name="ring" />
          {texts.showJewelry}
        </button>
        <button
          className="tool-btn"
          aria-pressed={arePointsVisible}
          onClick={() => updateSettings({ arePointsVisible: !arePointsVisible })}
        >
          <Icon name="points" />
          {texts.handPoints}
        </button>
        {onSwitchCamera && (
          <button className="tool-btn" disabled={!isCameraOn} onClick={onSwitchCamera}>
            <Icon name="flip" />
            {texts.flipCamera}
          </button>
        )}
      </div>
    </div>
  )
}
