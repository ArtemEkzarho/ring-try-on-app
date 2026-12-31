import { useEffect } from 'react'
import { useCamera } from '../camera/useCamera'
import { TEXTS, TextsContext } from '../i18n/texts'
import { useFitting } from '../jewelry/useFitting'
import { StartScreen } from '../screens/StartScreen'
import { TryOnScreen } from '../screens/TryOnScreen'
import { useSettings } from '../settings/useSettings'
import { SiteHeader } from './SiteHeader'

function App() {
  const [settings, updateSettings] = useSettings()
  const camera = useCamera()
  // Kept here, so both screens remember the same
  const fitting = useFitting(settings.placements, (placements) => updateSettings({ placements }))
  const { language } = settings
  const texts = TEXTS[language]

  useEffect(() => {
    document.documentElement.lang = language
    document.title = texts.title
  }, [language, texts])

  const header = (
    <SiteHeader language={language} onLanguageChange={(language) => updateSettings({ language })} />
  )

  return (
    <TextsContext value={texts}>
      {camera.status === 'off' ? (
        <StartScreen
          header={header}
          fitting={fitting}
          onStart={() => camera.startCamera(settings.camera)}
        />
      ) : (
        <TryOnScreen
          header={header}
          camera={camera}
          fitting={fitting}
          settings={settings}
          updateSettings={updateSettings}
        />
      )}
    </TextsContext>
  )
}

export default App
