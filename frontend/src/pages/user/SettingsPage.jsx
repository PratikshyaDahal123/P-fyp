import { useState, useEffect } from 'react'
import { Bell, Moon, Sun, Monitor, Globe, Save, Check, Volume2, Mail, Calendar, Droplet, Utensils } from 'lucide-react'
import { useSelector, useDispatch } from 'react-redux'
import UserLayout from '../../components/UserLayout'
import Toggle from '../../components/Toggle'
import { selectUser, updateUser } from '../../store/authSlice'
import { useUpdateSettingsMutation } from '../../services/authApi'
import { useTheme } from '../../store/ThemeContext'

export default function SettingsPage() {
  const dispatch = useDispatch()
  const user = useSelector(selectUser)
  const { themePreference, setTheme } = useTheme()
  const [updateSettings, { isLoading }] = useUpdateSettingsMutation()
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [error, setError] = useState('')

  // Initialize settings from user data or defaults
  const [notifications, setNotifications] = useState({
    mealReminders: user?.settings?.notifications?.mealReminders ?? true,
    waterReminders: user?.settings?.notifications?.waterReminders ?? true,
    progressUpdates: user?.settings?.notifications?.progressUpdates ?? true,
    emailNotifications: user?.settings?.notifications?.emailNotifications ?? false,
    consultationReminders: user?.settings?.notifications?.consultationReminders ?? true,
  })

  const [preferences, setPreferences] = useState({
    units: user?.settings?.preferences?.units || 'metric',
    theme: themePreference || 'system',
    language: user?.settings?.preferences?.language || 'en',
  })

  // Update state when user data changes
  useEffect(() => {
    if (user?.settings) {
      setNotifications({
        mealReminders: user.settings.notifications?.mealReminders ?? true,
        waterReminders: user.settings.notifications?.waterReminders ?? true,
        progressUpdates: user.settings.notifications?.progressUpdates ?? true,
        emailNotifications: user.settings.notifications?.emailNotifications ?? false,
        consultationReminders: user.settings.notifications?.consultationReminders ?? true,
      })
      setPreferences({
        units: user.settings.preferences?.units || 'metric',
        theme: user.settings.preferences?.theme || 'system',
        language: user.settings.preferences?.language || 'en',
      })
    }
  }, [user])

  const handleToggleNotification = (key) => {
    setNotifications(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const handleSaveSettings = async () => {
    try {
      setError('')
      const res = await updateSettings({ notifications, preferences }).unwrap()
      if (res.user) dispatch(updateUser(res.user))
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (err) {
      console.error('Failed to update settings:', err)
      setError(err?.data?.message || 'Failed to update settings')
    }
  }

  // Update theme via context when preferences change
  const handleThemeChange = (newTheme) => {
    setPreferences(prev => ({ ...prev, theme: newTheme }))
    setTheme(newTheme)
  }

  const notificationItems = [
    { 
      key: 'mealReminders', 
      icon: Utensils, 
      label: 'Meal Reminders', 
      description: 'Get notified to log your meals throughout the day' 
    },
    { 
      key: 'waterReminders', 
      icon: Droplet, 
      label: 'Water Reminders', 
      description: 'Stay hydrated with regular water intake reminders' 
    },
    { 
      key: 'progressUpdates', 
      icon: Bell, 
      label: 'Progress Updates', 
      description: 'Weekly summary of your health and fitness progress' 
    },
    { 
      key: 'consultationReminders', 
      icon: Calendar, 
      label: 'Consultation Reminders', 
      description: 'Get reminded about upcoming dietitian consultations' 
    },
    { 
      key: 'emailNotifications', 
      icon: Mail, 
      label: 'Email Notifications', 
      description: 'Receive important updates via email' 
    },
  ]

  const themeOptions = [
    { value: 'light', icon: Sun, label: 'Light' },
    { value: 'dark', icon: Moon, label: 'Dark' },
    { value: 'system', icon: Monitor, label: 'System' },
  ]

  return (
    <UserLayout>
      <div className="max-w-3xl mx-auto">
        {/* Page Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Settings</h1>
          <p className="text-sm text-muted-foreground">Manage your notifications and preferences</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
            {error}
          </div>
        )}

        <div className="space-y-6">
          {/* Notifications Section */}
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Volume2 className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold text-foreground">Notifications</h2>
            </div>
            <p className="text-sm text-muted-foreground mb-6">
              Choose what notifications you want to receive
            </p>
            
            <div className="space-y-4">
              {notificationItems.map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.key} className="flex items-center justify-between py-2">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Icon className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{item.label}</p>
                        <p className="text-sm text-muted-foreground">{item.description}</p>
                      </div>
                    </div>
                    <Toggle 
                      enabled={notifications[item.key]}
                      onChange={() => handleToggleNotification(item.key)}
                    />
                  </div>
                )
              })}
            </div>
          </div>

          {/* Appearance Section */}
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Sun className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold text-foreground">Appearance</h2>
            </div>
            <p className="text-sm text-muted-foreground mb-6">
              Customize how NutriTrack looks on your device
            </p>
            
            <div className="space-y-4">
              {/* Theme Selection */}
              <div>
                <label className="text-sm font-medium text-foreground mb-3 block">Theme</label>
                <div className="grid grid-cols-3 gap-3">
                  {themeOptions.map((option) => {
                    const Icon = option.icon
                    const isSelected = preferences.theme === option.value
                    return (
                      <button
                        key={option.value}
                        onClick={() => handleThemeChange(option.value)}
                        className={`flex flex-col items-center gap-2 p-4 rounded-xl border transition-all ${
                          isSelected 
                            ? 'border-primary bg-primary/10 text-primary' 
                            : 'border-border bg-background text-muted-foreground hover:border-primary/50'
                        }`}
                      >
                        <Icon className="w-6 h-6" />
                        <span className="text-sm font-medium">{option.label}</span>
                        {isSelected && <Check className="w-4 h-4" />}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          </div>

          {/* Units Section */}
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Globe className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold text-foreground">Regional Settings</h2>
            </div>
            
            <div className="space-y-4">
              {/* Units Selection */}
              <div>
                <label className="text-sm font-medium text-foreground mb-3 block">
                  Measurement Units
                </label>
                <div className="grid grid-cols-2 gap-3">
                  {['metric', 'imperial'].map((unit) => {
                    const isSelected = preferences.units === unit
                    return (
                      <button
                        key={unit}
                        onClick={() => setPreferences(prev => ({ ...prev, units: unit }))}
                        className={`flex flex-col items-center gap-1 p-4 rounded-xl border transition-all ${
                          isSelected 
                            ? 'border-primary bg-primary/10' 
                            : 'border-border bg-background hover:border-primary/50'
                        }`}
                      >
                        <span className={`text-sm font-medium ${isSelected ? 'text-primary' : 'text-foreground'}`}>
                          {unit === 'metric' ? 'Metric' : 'Imperial'}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          {unit === 'metric' ? 'kg, cm, ml' : 'lb, ft, oz'}
                        </span>
                      </button>
                    )
                  })}
                </div>
              </div>

              {/* Language Selection */}
              <div>
                <label className="text-sm font-medium text-foreground mb-2 block">Language</label>
                <select
                  value={preferences.language}
                  onChange={(e) => setPreferences(prev => ({ ...prev, language: e.target.value }))}
                  className="flex h-10 w-full max-w-xs rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                >
                  <option value="en">English</option>
                  <option value="es">Español</option>
                  <option value="fr">Français</option>
                  <option value="de">Deutsch</option>
                  <option value="hi">हिंदी</option>
                </select>
              </div>
            </div>
          </div>

          {/* Save Button */}
          <div className="flex justify-end">
            <button
              onClick={handleSaveSettings}
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
            >
              {saveSuccess ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
              {isLoading ? 'Saving...' : saveSuccess ? 'Saved!' : 'Save Settings'}
            </button>
          </div>
        </div>
      </div>
    </UserLayout>
  )
}
