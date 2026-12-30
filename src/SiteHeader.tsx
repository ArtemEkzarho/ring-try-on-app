import type { Language } from './settings'
import { useTexts } from './texts'

const LANGUAGES: Array<{ id: Language; label: string; name: string }> = [
  { id: 'uk', label: 'Укр', name: 'Українська' },
  { id: 'en', label: 'Eng', name: 'English' },
]

interface SiteHeaderProps {
  language: Language
  onLanguageChange: (language: Language) => void
}

export function SiteHeader({ language, onLanguageChange }: SiteHeaderProps) {
  const texts = useTexts()

  return (
    <header className="site-header">
      {texts.title}
      <div className="languages">
        {LANGUAGES.map(({ id, label, name }) => (
          <button
            key={id}
            className="language-btn"
            lang={id}
            aria-label={name}
            aria-pressed={id === language}
            onClick={() => onLanguageChange(id)}
          >
            {label}
          </button>
        ))}
      </div>
    </header>
  )
}
