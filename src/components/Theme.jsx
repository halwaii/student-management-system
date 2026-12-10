import { createContext, useContext, useState } from 'react'
import { Moon, Sparkles, Sun } from 'lucide-react'

const ThemeContext = createContext(null)
const modes = [
  { id: 'light', label: 'Light', Icon: Sun, background: '#F6F8FC' },
  { id: 'dark', label: 'Dark', Icon: Moon, background: '#0D1117' },
  { id: 'night', label: 'Night', Icon: Sparkles, background: '#050507' },
]

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(document.documentElement.dataset.theme)

  function choose(mode) {
    document.documentElement.dataset.theme = mode.id
    document.querySelector('meta[name="theme-color"]').content = mode.background
    setTheme(mode.id)
    try { localStorage.setItem('campus-desk-theme', mode.id) } catch { /* Apply for this visit. */ }
  }

  return <ThemeContext.Provider value={{ theme, choose }}>{children}</ThemeContext.Provider>
}

export function ThemeSelector() {
  const { theme, choose } = useContext(ThemeContext)

  return <div className="theme-selector" role="group" aria-label="Appearance" data-selected={theme}>
    {modes.map((mode) => <button key={mode.id} type="button" aria-label={mode.label + ' mode'} title={mode.label + ' mode'}
      aria-pressed={mode.id === theme} onClick={() => choose(mode)}><mode.Icon size={15} aria-hidden="true" /></button>)}
  </div>
}
