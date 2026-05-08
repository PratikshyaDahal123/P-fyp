import { createContext, useContext, useState, useEffect } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { selectUser, updateUser } from '../store/authSlice'
import { useUpdateSettingsMutation } from '../services/authApi'

const ThemeContext = createContext()

export function ThemeProvider({ children }) {
  const user = useSelector(selectUser)
  const dispatch = useDispatch()
  const [updateSettings] = useUpdateSettingsMutation()
  
  // Get initial theme from user settings or localStorage or default to light
  const getInitialTheme = () => {
    const userTheme = user?.settings?.preferences?.theme
    if (userTheme && userTheme !== 'system') return userTheme
    
    const stored = localStorage.getItem('theme')
    if (stored && stored !== 'system') return stored
    
    // Default to light mode
    return 'light'
  }

  const [theme, setThemeState] = useState(getInitialTheme)
  const [themePreference, setThemePreference] = useState(
    user?.settings?.preferences?.theme || localStorage.getItem('themePreference') || 'light'
  )

  // Apply theme to document
  useEffect(() => {
    const root = document.documentElement
    if (theme === 'dark') {
      root.classList.add('dark')
    } else {
      root.classList.remove('dark')
    }
    localStorage.setItem('theme', theme)
  }, [theme])

  // Listen for system theme changes when using system preference
  useEffect(() => {
    if (themePreference !== 'system') return

    const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = (e) => {
      setThemeState(e.matches ? 'dark' : 'light')
    }

    mediaQuery.addEventListener('change', handleChange)
    return () => mediaQuery.removeEventListener('change', handleChange)
  }, [themePreference])

  // Update when user settings change
  useEffect(() => {
    if (user?.settings?.preferences?.theme) {
      const userPref = user.settings.preferences.theme
      setThemePreference(userPref)
      if (userPref === 'system') {
        setThemeState(window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
      } else {
        setThemeState(userPref)
      }
    }
  }, [user?.settings?.preferences?.theme])

  const setTheme = async (newTheme) => {
    setThemePreference(newTheme)
    localStorage.setItem('themePreference', newTheme)
    
    if (newTheme === 'system') {
      setThemeState(window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light')
    } else {
      setThemeState(newTheme)
    }

    // Save to backend if logged in
    if (user) {
      try {
        const res = await updateSettings({ preferences: { theme: newTheme } }).unwrap()
        if (res.user) dispatch(updateUser(res.user))
      } catch (err) {
        console.error('Failed to save theme preference:', err)
      }
    }
  }

  const toggleTheme = () => {
    const newTheme = theme === 'dark' ? 'light' : 'dark'
    setTheme(newTheme)
  }

  const isDark = theme === 'dark'

  return (
    <ThemeContext.Provider value={{ theme, themePreference, setTheme, toggleTheme, isDark }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const context = useContext(ThemeContext)
  if (!context) {
    throw new Error('useTheme must be used within a ThemeProvider')
  }
  return context
}
