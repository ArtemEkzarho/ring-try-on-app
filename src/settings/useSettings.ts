import { useCallback, useEffect, useState } from 'react'
import { readSettings, writeSettings, type Settings } from './settings'

// Dragging the slider changes settings many times a second, and Safari throws an error
// when the address is updated too often
const LINK_UPDATE_DELAY_MS = 300

/** The settings of the page, kept in its address, so a copied link opens the same look. */
export function useSettings() {
  const [settings, setSettings] = useState(() => readSettings(window.location.search))

  useEffect(() => {
    const timer = setTimeout(() => {
      const { pathname, search, hash } = window.location
      const newSearch = writeSettings(search, settings)
      if (newSearch !== search) {
        // Replaced rather than added, so "back" still leaves the page
        window.history.replaceState(window.history.state, '', pathname + newSearch + hash)
      }
    }, LINK_UPDATE_DELAY_MS)
    return () => clearTimeout(timer)
  }, [settings])

  const updateSettings = useCallback(
    (change: Partial<Settings>) => setSettings((current) => ({ ...current, ...change })),
    []
  )

  return [settings, updateSettings] as const
}
