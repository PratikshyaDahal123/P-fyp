import { useState } from 'react'
import { Dumbbell, Plus, Search, Flame, X, Clock } from 'lucide-react'
import UserLayout from '../../components/UserLayout'
import { useGetActivityQuery, useDeleteActivityMutation, useAddActivityMutation } from '../../services/lifestyleApi'

export default function ActivityLogPage() {
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [formData, setFormData] = useState({
    name: '',
    category: 'cardio',
    hours: 0,
    minutes: 30,
    caloriesBurned: 0,
    notes: ''
  })
  const [searchTerm, setSearchTerm] = useState('')

  const today = new Date().toISOString().split('T')[0]
  const { data: activityData, isLoading } = useGetActivityQuery({ date: today })
  const [deleteActivity] = useDeleteActivityMutation()
  const [addActivity, { isLoading: isAdding }] = useAddActivityMutation()

  const activities = activityData?.data?.activities || []
  const totalCalories = activities.reduce((sum, a) => sum + (a.caloriesBurned || 0), 0)

  const popularActivities = [
    { name: 'Running', category: 'cardio', caloriesPerMin: 10 },
    { name: 'Cycling', category: 'cardio', caloriesPerMin: 8 },
    { name: 'Swimming', category: 'cardio', caloriesPerMin: 11 },
    { name: 'Yoga', category: 'flexibility', caloriesPerMin: 3 },
    { name: 'Weightlifting', category: 'strength', caloriesPerMin: 6 },
    { name: 'Walking', category: 'cardio', caloriesPerMin: 4 },
    { name: 'Dancing', category: 'cardio', caloriesPerMin: 7 },
    { name: 'Sports', category: 'sports', caloriesPerMin: 8 }
  ]

  const handleDelete = async (activityId) => {
    if (!window.confirm('Are you sure you want to delete this activity?')) return
    
    try {
      await deleteActivity({ date: today, activityId }).unwrap()
    } catch (error) {
      console.error('Failed to delete activity:', error)
      alert(error?.data?.message || 'Failed to delete activity')
    }
  }

  const handleQuickAdd = (activity) => {
    setFormData({
      ...formData,
      name: activity.name,
      category: activity.category,
      caloriesBurned: activity.caloriesPerMin * (formData.hours * 60 + formData.minutes)
    })
    setSearchTerm(activity.name)
    setShowAddDialog(true)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    
    const totalMinutes = (parseInt(formData.hours) || 0) * 60 + (parseInt(formData.minutes) || 0)
    
    if (!formData.name.trim()) {
      alert('Please enter an activity name')
      return
    }
    
    if (totalMinutes <= 0) {
      alert('Please enter a valid duration')
      return
    }

    try {
      await addActivity({
        date: today,
        name: formData.name.trim(),
        category: formData.category,
        duration: totalMinutes,
        caloriesBurned: parseInt(formData.caloriesBurned) || 0,
        notes: formData.notes.trim()
      }).unwrap()
      
      // Reset form
      setFormData({
        name: '',
        category: 'cardio',
        hours: 0,
        minutes: 30,
        caloriesBurned: 0,
        notes: ''
      })
      setSearchTerm('')
      setShowAddDialog(false)
    } catch (error) {
      console.error('Failed to add activity:', error)
      alert(error?.data?.message || 'Failed to log activity')
    }
  }

  const formatDuration = (minutes) => {
    const hours = Math.floor(minutes / 60)
    const mins = minutes % 60
    
    if (hours > 0 && mins > 0) {
      return `${hours}h ${mins}m`
    } else if (hours > 0) {
      return `${hours}h`
    } else {
      return `${mins}m`
    }
  }

  return (
    <UserLayout>
      <div>
        {/* Page Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Activity Log</h1>
          <p className="text-sm text-muted-foreground">Track your workouts</p>
        </div>
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
          <div className="rounded-xl border border-border bg-card p-6">
            <p className="text-sm text-muted-foreground mb-2">Total Activities</p>
            <p className="text-3xl font-bold text-foreground">{activities.length}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-6">
            <p className="text-sm text-muted-foreground mb-2">Calories Burned</p>
            <div className="flex items-center gap-2">
              <p className="text-3xl font-bold text-foreground">{totalCalories}</p>
              <Flame className="w-6 h-6 text-orange-500" />
            </div>
          </div>
          <div className="rounded-xl border border-border bg-card p-6">
            <p className="text-sm text-muted-foreground mb-2">Total Duration</p>
            <div className="flex items-center gap-2">
              <p className="text-3xl font-bold text-foreground">
                {formatDuration(activities.reduce((sum, a) => sum + a.duration, 0))}
              </p>
              <Clock className="w-6 h-6 text-primary" />
            </div>
          </div>
        </div>

        {/* Activities List */}
        <div className="rounded-xl border border-border bg-card p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-foreground">Today's Activities</h2>
            <button
              onClick={() => setShowAddDialog(true)}
              className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
            >
              <Plus className="w-4 h-4" />
              Log Activity
            </button>
          </div>

          {activities.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              <Dumbbell className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="text-sm">No activities logged yet</p>
            </div>
          ) : (
            <div className="space-y-3">
              {activities.map((activity) => (
                <div
                  key={activity._id || activity.id}
                  className="flex items-center justify-between p-4 rounded-lg bg-muted/50"
                >
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-12 h-12 rounded-full flex items-center justify-center ${
                        activity.intensity === 'high'
                          ? 'bg-orange-500/10'
                          : activity.intensity === 'medium'
                          ? 'bg-primary/10'
                          : 'bg-accent/10'
                      }`}
                    >
                      <Dumbbell
                        className={`w-6 h-6 ${
                          activity.intensity === 'high'
                            ? 'text-orange-500'
                            : activity.intensity === 'medium'
                            ? 'text-primary'
                            : 'text-accent'
                        }`}
                      />
                    </div>
                    <div>
                      <p className="font-medium text-foreground">{activity.name}</p>
                      <p className="text-sm text-muted-foreground">
                        {formatDuration(activity.duration)}
                        {activity.category && ` • ${activity.category}`}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <p className="text-lg font-semibold text-foreground">{activity.caloriesBurned}</p>
                      <p className="text-xs text-muted-foreground">cal burned</p>
                    </div>
                    <button 
                      onClick={() => handleDelete(activity._id || activity.id)}
                      className="p-2 rounded-lg hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Popular Activities */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Popular Activities</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {popularActivities.map((activity, i) => (
              <button
                key={i}
                onClick={() => handleQuickAdd(activity)}
                className="p-3 rounded-lg border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors text-sm font-medium"
              >
                {activity.name}
              </button>
            ))}
          </div>
        </div>

        {/* Add Activity Dialog */}
        {showAddDialog && (
          <div 
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-in fade-in duration-200"
            onClick={(e) => {
              if (e.target === e.currentTarget) setShowAddDialog(false)
            }}
          >
            <div className="bg-card rounded-xl border border-border max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 animate-in zoom-in duration-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground">Log Activity</h3>
                <button
                  onClick={() => setShowAddDialog(false)}
                  className="p-1 rounded-lg hover:bg-accent transition-colors"
                >
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Activity Name */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Activity Name *
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <input
                      type="text"
                      placeholder="e.g., Running, Dancing, Swimming..."
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="flex h-10 w-full rounded-md border border-input bg-background pl-10 pr-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                      required
                    />
                  </div>
                </div>

                {/* Category */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Category
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                  >
                    <option value="cardio">Cardio</option>
                    <option value="strength">Strength Training</option>
                    <option value="flexibility">Flexibility</option>
                    <option value="sports">Sports</option>
                    <option value="other">Other</option>
                  </select>
                </div>

                {/* Duration (Hours and Minutes) */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Duration *
                  </label>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Hours</label>
                      <input
                        type="number"
                        min="0"
                        max="23"
                        placeholder="0"
                        value={formData.hours}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 0
                          setFormData({ ...formData, hours: Math.max(0, Math.min(23, val)) })
                        }}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                      />
                    </div>
                    <div>
                      <label className="text-xs text-muted-foreground mb-1 block">Minutes</label>
                      <input
                        type="number"
                        min="0"
                        max="59"
                        placeholder="30"
                        value={formData.minutes}
                        onChange={(e) => {
                          const val = parseInt(e.target.value) || 0
                          setFormData({ ...formData, minutes: Math.max(0, Math.min(59, val)) })
                        }}
                        className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                      />
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">
                    Total: {formatDuration((formData.hours * 60) + formData.minutes)}
                  </p>
                </div>

                {/* Calories Burned */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Calories Burned (optional)
                  </label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g., 300"
                    value={formData.caloriesBurned || ''}
                    onChange={(e) => setFormData({ ...formData, caloriesBurned: e.target.value })}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                  />
                </div>

                {/* Notes */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Notes (optional)
                  </label>
                  <textarea
                    placeholder="How did you feel? Any specific details..."
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={3}
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors resize-none"
                  />
                </div>

                {/* Buttons */}
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setShowAddDialog(false)
                      setFormData({
                        name: '',
                        category: 'cardio',
                        hours: 0,
                        minutes: 30,
                        caloriesBurned: 0,
                        notes: ''
                      })
                      setSearchTerm('')
                    }}
                    className="flex-1 inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors"
                    disabled={isAdding}
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={isAdding}
                    className="flex-1 inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isAdding ? 'Logging...' : 'Log Activity'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </UserLayout>
  )
}
