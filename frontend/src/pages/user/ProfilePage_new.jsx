import { useState } from 'react'
import { User, Camera, Save, Check } from 'lucide-react'
import { useSelector, useDispatch } from 'react-redux'
import UserLayout from '../../components/UserLayout'
import { selectUser, updateUser } from '../../store/authSlice'
import { useUpdateMeMutation } from '../../services/authApi'

const DIETARY_OPTIONS = [
  'Vegetarian', 'Vegan', 'Gluten-Free', 'Dairy-Free',
  'Keto', 'Paleo', 'Low-Carb', 'Low-Fat', 'Halal', 'Kosher',
  'Nut-Free', 'Pescatarian',
]

export default function ProfilePage() {
  const dispatch = useDispatch()
  const user = useSelector(selectUser)
  const [updateMe, { isLoading: isSaving }] = useUpdateMeMutation()
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [error, setError] = useState('')

  const [profileForm, setProfileForm] = useState({
    name: user?.name || '',
    email: user?.email || '',
    age: user?.age || '',
    gender: user?.gender || '',
    height: user?.height || '',
    weight: user?.weight || '',
    goal: user?.goal || 'maintenance',
    activityLevel: user?.activityLevel || 'sedentary',
    dailyCalorieGoal: user?.dailyCalorieGoal || 2000,
    dailyWaterGoal: user?.dailyWaterGoal || 2500,
    dietaryPreferences: user?.dietaryPreferences || [],
  })

  const togglePreference = (pref) => {
    setProfileForm((prev) => ({
      ...prev,
      dietaryPreferences: prev.dietaryPreferences.includes(pref)
        ? prev.dietaryPreferences.filter((p) => p !== pref)
        : [...prev.dietaryPreferences, pref],
    }))
  }

  const handleProfileUpdate = async (e) => {
    e.preventDefault()
    setError('')
    try {
      const payload = { ...profileForm }
      delete payload.email // email not updatable via this endpoint
      // Convert numeric fields
      if (payload.age) payload.age = Number(payload.age)
      if (payload.height) payload.height = Number(payload.height)
      if (payload.weight) payload.weight = Number(payload.weight)
      if (payload.dailyCalorieGoal) payload.dailyCalorieGoal = Number(payload.dailyCalorieGoal)
      if (payload.dailyWaterGoal) payload.dailyWaterGoal = Number(payload.dailyWaterGoal)

      const res = await updateMe(payload).unwrap()
      if (res.user) dispatch(updateUser(res.user))
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (err) {
      console.error('Failed to update profile:', err)
      setError(err?.data?.message || 'Failed to update profile. Please try again.')
    }
  }

  return (
    <UserLayout>
      <div className="max-w-3xl mx-auto">
        {/* Page Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">My Profile</h1>
          <p className="text-sm text-muted-foreground">Manage your personal information and health goals</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
            {error}
          </div>
        )}

        <div className="space-y-6">
          {/* Profile Picture */}
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <User className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold text-foreground">Profile Picture</h2>
            </div>
            <div className="flex items-center gap-4">
              <div className="w-20 h-20 rounded-full bg-gradient-to-br from-primary to-accent flex items-center justify-center shadow-lg overflow-hidden">
                {user?.profilePicture?.url ? (
                  <img 
                    src={user.profilePicture.url} 
                    alt={user.name} 
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <span className="text-2xl font-bold text-white">
                    {user?.name?.charAt(0).toUpperCase() || 'U'}
                  </span>
                )}
              </div>
              <div>
                <button className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-input bg-background text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors">
                  <Camera className="w-4 h-4" />
                  Change Photo
                </button>
                <p className="text-xs text-muted-foreground mt-2">JPG, PNG or GIF. Max 2MB.</p>
              </div>
            </div>
          </div>

          {/* Personal Information */}
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4">
              Personal Information
            </h2>
            <form onSubmit={handleProfileUpdate} className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Full Name</label>
                  <input
                    type="text"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, name: e.target.value }))}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Email</label>
                  <input type="email" value={profileForm.email} disabled
                    className="flex h-10 w-full rounded-md border border-input bg-muted px-3 py-2 text-sm text-muted-foreground cursor-not-allowed"
                  />
                  <p className="text-xs text-muted-foreground">Email cannot be changed</p>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Age</label>
                  <input type="number" value={profileForm.age}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, age: e.target.value }))}
                    placeholder="25" min="1" max="120"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Gender</label>
                  <select value={profileForm.gender}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, gender: e.target.value }))}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                  >
                    <option value="">Select</option>
                    <option value="male">Male</option>
                    <option value="female">Female</option>
                    <option value="other">Other</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Height (cm)</label>
                  <input type="number" value={profileForm.height}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, height: e.target.value }))}
                    placeholder="170" min="50" max="300"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Weight (kg)</label>
                  <input type="number" value={profileForm.weight}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, weight: e.target.value }))}
                    placeholder="70" min="1" max="700"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Goal</label>
                  <select value={profileForm.goal}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, goal: e.target.value }))}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                  >
                    <option value="weight_loss">Weight Loss</option>
                    <option value="maintenance">Maintenance</option>
                    <option value="weight_gain">Weight Gain</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Activity Level</label>
                  <select value={profileForm.activityLevel}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, activityLevel: e.target.value }))}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                  >
                    <option value="sedentary">Sedentary (little or no exercise)</option>
                    <option value="lightly_active">Lightly Active (1-3 days/week)</option>
                    <option value="moderately_active">Moderately Active (3-5 days/week)</option>
                    <option value="very_active">Very Active (6-7 days/week)</option>
                    <option value="extra_active">Extra Active (very hard exercise)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Daily Calorie Goal</label>
                  <input type="number" value={profileForm.dailyCalorieGoal}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, dailyCalorieGoal: e.target.value }))}
                    min="500" max="10000"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                  />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Daily Water Goal (ml)</label>
                  <input type="number" value={profileForm.dailyWaterGoal}
                    onChange={(e) => setProfileForm((prev) => ({ ...prev, dailyWaterGoal: e.target.value }))}
                    min="100" max="20000"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                  />
                </div>
              </div>

              {/* Dietary Preferences */}
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Dietary Preferences & Restrictions</label>
                <p className="text-xs text-muted-foreground mb-2">Select all that apply to your diet</p>
                <div className="flex flex-wrap gap-2">
                  {DIETARY_OPTIONS.map((pref) => {
                    const selected = profileForm.dietaryPreferences.includes(pref)
                    return (
                      <button key={pref} type="button" onClick={() => togglePreference(pref)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                          selected
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-background text-muted-foreground border-input hover:border-primary hover:text-foreground'
                        }`}
                      >
                        {selected && <Check className="w-3 h-3 inline mr-1" />}
                        {pref}
                      </button>
                    )
                  })}
                </div>
              </div>

              <div className="flex justify-end pt-4">
                <button type="submit" disabled={isSaving}
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  {saveSuccess ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                  {isSaving ? 'Saving...' : saveSuccess ? 'Saved!' : 'Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>
    </UserLayout>
  )
}
