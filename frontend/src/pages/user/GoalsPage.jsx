import { useState, useRef, useEffect } from 'react'
import { 
  Target, Plus, Trophy, Calendar, TrendingUp, X, Trash2, Check, Edit2,
  Scale, Salad, Dumbbell, Droplet, Moon, Bell, ChevronDown, ArrowUp
} from 'lucide-react'
import UserLayout from '../../components/UserLayout'
import {
  useGetGoalsQuery,
  useCreateGoalMutation,
  useUpdateGoalMutation,
  useDeleteGoalMutation,
  useGetRemindersQuery
} from '../../services/goalsApi'
import { useGetProgressLogsQuery } from '../../services/progressApi'

const categoryConfig = {
  weight: { icon: Scale, label: 'Weight' },
  nutrition: { icon: Salad, label: 'Nutrition' },
  exercise: { icon: Dumbbell, label: 'Exercise' },
  water: { icon: Droplet, label: 'Water' },
  sleep: { icon: Moon, label: 'Sleep' },
  custom: { icon: Target, label: 'Custom' }
}

const categoryColors = {
  weight: 'bg-blue-500/10 text-blue-500 border-blue-500/20',
  nutrition: 'bg-green-500/10 text-green-500 border-green-500/20',
  exercise: 'bg-orange-500/10 text-orange-500 border-orange-500/20',
  water: 'bg-cyan-500/10 text-cyan-500 border-cyan-500/20',
  sleep: 'bg-purple-500/10 text-purple-500 border-purple-500/20',
  custom: 'bg-pink-500/10 text-pink-500 border-pink-500/20'
}

const unitOptions = [
  { value: 'kg', label: 'Kilograms (kg)' },
  { value: 'lbs', label: 'Pounds (lbs)' },
  { value: 'g', label: 'Grams (g)' },
  { value: 'cal', label: 'Calories (cal)' },
  { value: 'kcal', label: 'Kilocalories (kcal)' },
  { value: 'min', label: 'Minutes (min)' },
  { value: 'hours', label: 'Hours' },
  { value: 'ml', label: 'Milliliters (ml)' },
  { value: 'L', label: 'Liters (L)' },
  { value: 'glasses', label: 'Glasses' },
  { value: 'steps', label: 'Steps' },
  { value: 'km', label: 'Kilometers (km)' },
  { value: 'miles', label: 'Miles' },
  { value: 'reps', label: 'Repetitions' },
  { value: 'sets', label: 'Sets' },
  { value: 'days', label: 'Days' },
  { value: '%', label: 'Percentage (%)' }
]

export default function GoalsPage() {
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [editingGoal, setEditingGoal] = useState(null)
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false)
  const [quickUpdateGoal, setQuickUpdateGoal] = useState(null)
  const categoryDropdownRef = useRef(null)
  const [formData, setFormData] = useState({
    title: '',
    category: 'custom',
    target: '',
    unit: '',
    current: 0,
    startDate: new Date().toISOString().split('T')[0],
    deadline: ''
  })

  // Close dropdown when clicking outside
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (categoryDropdownRef.current && !categoryDropdownRef.current.contains(event.target)) {
        setShowCategoryDropdown(false)
      }
    }
    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  const { data: goalsData, isLoading } = useGetGoalsQuery()
  const { data: remindersData } = useGetRemindersQuery()
  const { data: progressData } = useGetProgressLogsQuery()
  const [createGoal, { isLoading: isCreating }] = useCreateGoalMutation()
  const [updateGoal, { isLoading: isUpdating }] = useUpdateGoalMutation()
  const [deleteGoal] = useDeleteGoalMutation()

  const goals = goalsData?.data || []
  const reminders = remindersData?.data || []
  const progressLogs = progressData?.data || []

  // Get latest weight from progress logs (create copy before sorting to avoid mutation)
  const latestWeight = progressLogs.length > 0 
    ? [...progressLogs].sort((a, b) => new Date(b.date) - new Date(a.date))[0]?.weight 
    : null

  const activeGoals = goals.filter(g => !g.isCompleted)
  const completedGoals = goals.filter(g => g.isCompleted)

  // Auto-sync weight goals with latest weight log
  useEffect(() => {
    if (latestWeight && goals.length > 0) {
      const weightGoals = goals.filter(g => g.category === 'weight' && !g.isCompleted && g.target)
      
      weightGoals.forEach(async (goal) => {
        // Only update if the current value differs from latest weight
        if (goal.current !== latestWeight) {
          try {
            await updateGoal({
              id: goal._id,
              current: latestWeight
            }).unwrap()
          } catch (error) {
            console.error('Failed to auto-sync weight goal:', error)
          }
        }
      })
    }
  }, [latestWeight, goals, updateGoal])

  const handleOpenDialog = (goal = null) => {
    if (goal) {
      setEditingGoal(goal)
      setFormData({
        title: goal.title,
        category: goal.category,
        target: goal.target || '',
        unit: goal.unit || '',
        current: goal.current || 0,
        startDate: goal.startDate,
        deadline: goal.deadline || ''
      })
    } else {
      setEditingGoal(null)
      setFormData({
        title: '',
        category: 'custom',
        target: '',
        unit: '',
        current: 0,
        startDate: new Date().toISOString().split('T')[0],
        deadline: ''
      })
    }
    setShowAddDialog(true)
  }

  const handleCloseDialog = () => {
    setShowAddDialog(false)
    setEditingGoal(null)
    setShowCategoryDropdown(false)
    setFormData({
      title: '',
      category: 'custom',
      target: '',
      unit: '',
      current: 0,
      startDate: new Date().toISOString().split('T')[0],
      deadline: ''
    })
  }

  const handleCategorySelect = (categoryKey) => {
    setFormData({ ...formData, category: categoryKey })
    setShowCategoryDropdown(false)
  }

  const handleQuickUpdate = async (goal, newValue) => {
    try {
      await updateGoal({
        id: goal._id,
        current: Number(newValue)
      }).unwrap()
      setQuickUpdateGoal(null)
    } catch (error) {
      console.error('Failed to update progress:', error)
      alert(error?.data?.message || 'Failed to update progress')
    }
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    if (!formData.title.trim()) {
      alert('Please enter a goal title')
      return
    }

    const payload = {
      title: formData.title.trim(),
      category: formData.category,
      startDate: formData.startDate,
      ...(formData.target && { target: Number(formData.target) }),
      ...(formData.unit && { unit: formData.unit.trim() }),
      ...(formData.current && { current: Number(formData.current) }),
      ...(formData.deadline && { deadline: formData.deadline })
    }

    try {
      if (editingGoal) {
        await updateGoal({ id: editingGoal._id, ...payload }).unwrap()
      } else {
        await createGoal(payload).unwrap()
      }
      handleCloseDialog()
    } catch (error) {
      console.error('Failed to save goal:', error)
      alert(error?.data?.message || 'Failed to save goal')
    }
  }

  const handleToggleComplete = async (goal) => {
    try {
      await updateGoal({
        id: goal._id,
        isCompleted: !goal.isCompleted
      }).unwrap()
    } catch (error) {
      console.error('Failed to update goal:', error)
      alert(error?.data?.message || 'Failed to update goal')
    }
  }

  const handleDelete = async (goalId) => {
    if (!window.confirm('Are you sure you want to delete this goal?')) return

    try {
      await deleteGoal(goalId).unwrap()
    } catch (error) {
      console.error('Failed to delete goal:', error)
      alert(error?.data?.message || 'Failed to delete goal')
    }
  }

  const calculateProgress = (goal) => {
    if (!goal.target) return 0
    const progress = (goal.current / goal.target) * 100
    return Math.min(Math.max(progress, 0), 100)
  }

  const getDaysRemaining = (deadline) => {
    if (!deadline) return null
    const today = new Date()
    const end = new Date(deadline)
    const diffTime = end - today
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
    return diffDays
  }

  const getProgressColor = (progress) => {
    if (progress >= 75) return 'bg-green-500'
    if (progress >= 50) return 'bg-blue-500'
    if (progress >= 25) return 'bg-yellow-500'
    return 'bg-orange-500'
  }

  const GoalCard = ({ goal }) => {
    const progress = calculateProgress(goal)
    const daysLeft = getDaysRemaining(goal.deadline)
    const CategoryIcon = categoryConfig[goal.category]?.icon || Target
    const [progressInput, setProgressInput] = useState('')
    const [showProgressInput, setShowProgressInput] = useState(false)

    const handleAddProgress = async () => {
      const additionalProgress = Number(progressInput)
      if (!additionalProgress || additionalProgress <= 0) {
        alert('Please enter a valid positive number')
        return
      }

      const newCurrent = (goal.current || 0) + additionalProgress

      try {
        await updateGoal({
          id: goal._id,
          current: newCurrent
        }).unwrap()
        setProgressInput('')
        setShowProgressInput(false)
      } catch (error) {
        console.error('Failed to update progress:', error)
        alert(error?.data?.message || 'Failed to update progress')
      }
    }

    return (
      <div className={`rounded-xl border bg-card p-5 transition-all hover:shadow-md ${
        goal.isCompleted ? 'opacity-70 border-green-500/30 bg-green-500/5' : 'border-border'
      }`}>
        <div className="flex items-start justify-between mb-3">
          <div className="flex items-center gap-3 flex-1">
            <div className={`w-12 h-12 rounded-xl border flex items-center justify-center ${
              categoryColors[goal.category]
            }`}>
              <CategoryIcon className="w-6 h-6" />
            </div>
            <div className="flex-1">
              <h3 className={`font-semibold text-foreground ${goal.isCompleted ? 'line-through' : ''}`}>
                {goal.title}
              </h3>
              <p className="text-xs text-muted-foreground capitalize">{goal.category}</p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {!goal.isCompleted && (
              <button
                onClick={() => handleOpenDialog(goal)}
                className="p-2 rounded-lg hover:bg-accent transition-colors text-muted-foreground hover:text-foreground"
                title="Edit goal"
              >
                <Edit2 className="w-4 h-4" />
              </button>
            )}
            <button
              onClick={() => handleToggleComplete(goal)}
              className={`p-2 rounded-lg transition-colors ${
                goal.isCompleted
                  ? 'bg-green-500/10 text-green-500 hover:bg-green-500/20'
                  : 'hover:bg-accent text-muted-foreground hover:text-foreground'
              }`}
              title={goal.isCompleted ? 'Mark incomplete' : 'Mark complete'}
            >
              <Check className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleDelete(goal._id)}
              className="p-2 rounded-lg hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
              title="Delete goal"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        {goal.target && (
          <>
            <div className="mb-3">
              <div className="flex items-center justify-between text-sm mb-1">
                <span className="text-muted-foreground">Progress</span>
                {quickUpdateGoal === goal._id ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.01"
                      defaultValue={goal.current}
                      autoFocus
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleQuickUpdate(goal, e.target.value)
                        } else if (e.key === 'Escape') {
                          setQuickUpdateGoal(null)
                        }
                      }}
                      onBlur={(e) => {
                        if (e.target.value !== String(goal.current)) {
                          handleQuickUpdate(goal, e.target.value)
                        } else {
                          setQuickUpdateGoal(null)
                        }
                      }}
                      className="w-20 h-7 px-2 text-sm rounded border border-input bg-background focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    <span className="text-muted-foreground">/ {goal.target} {goal.unit}</span>
                  </div>
                ) : (
                  <button
                    onClick={() => setQuickUpdateGoal(goal._id)}
                    className="font-medium text-foreground hover:text-primary transition-colors"
                    title="Click to edit current value"
                  >
                    {goal.current} / {goal.target} {goal.unit}
                  </button>
                )}
              </div>
              <div className="w-full h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-500 ${getProgressColor(progress)}`}
                  style={{ width: `${progress}%` }}
                />
              </div>
              <p className="text-xs text-muted-foreground mt-1">{progress.toFixed(0)}% complete</p>
            </div>

            {/* Quick Add Progress */}
            {!goal.isCompleted && (
              <div className="mb-3">
                {showProgressInput ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      step="0.01"
                      placeholder={`Add ${goal.unit || 'progress'}`}
                      value={progressInput}
                      onChange={(e) => setProgressInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          handleAddProgress()
                        } else if (e.key === 'Escape') {
                          setShowProgressInput(false)
                          setProgressInput('')
                        }
                      }}
                      autoFocus
                      className="flex-1 h-9 px-3 rounded-md border border-input bg-background text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                    />
                    <button
                      onClick={handleAddProgress}
                      disabled={!progressInput}
                      className="px-3 h-9 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                    >
                      Add
                    </button>
                    <button
                      onClick={() => {
                        setShowProgressInput(false)
                        setProgressInput('')
                      }}
                      className="px-3 h-9 rounded-md border border-input bg-background text-sm font-medium hover:bg-accent transition-colors"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={() => setShowProgressInput(true)}
                    className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg border border-dashed border-border hover:border-primary hover:bg-primary/5 transition-colors text-sm font-medium text-muted-foreground hover:text-primary"
                  >
                    <ArrowUp className="w-4 h-4" />
                    Add Progress
                  </button>
                )}
              </div>
            )}
          </>
        )}

        <div className="flex items-center gap-4 text-xs text-muted-foreground">
          {goal.startDate && (
            <div className="flex items-center gap-1">
              <Calendar className="w-3 h-3" />
              <span>Started {new Date(goal.startDate).toLocaleDateString()}</span>
            </div>
          )}
          {daysLeft !== null && (
            <div className="flex items-center gap-1">
              <TrendingUp className="w-3 h-3" />
              <span className={daysLeft < 0 ? 'text-destructive' : daysLeft <= 7 ? 'text-orange-500' : ''}>
                {daysLeft < 0 ? `Overdue by ${Math.abs(daysLeft)} days` : `${daysLeft} days left`}
              </span>
            </div>
          )}
        </div>

        {goal.isCompleted && goal.completedAt && (
          <div className="mt-3 pt-3 border-t border-border">
            <p className="text-xs text-green-600 dark:text-green-400 flex items-center gap-1">
              <Trophy className="w-3 h-3" />
              Completed on {new Date(goal.completedAt).toLocaleDateString()}
            </p>
          </div>
        )}
      </div>
    )
  }

  return (
    <UserLayout>
      <div>
        {/* Page Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Target className="w-7 h-7 text-primary" />
            Goals
          </h1>
          <p className="text-sm text-muted-foreground">Set and track your health goals</p>
        </div>

        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground mb-1">Total Goals</p>
            <p className="text-3xl font-bold text-foreground">{goals.length}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground mb-1">Active</p>
            <p className="text-3xl font-bold text-primary">{activeGoals.length}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground mb-1">Completed</p>
            <p className="text-3xl font-bold text-green-500">{completedGoals.length}</p>
          </div>
          <div className="rounded-xl border border-border bg-card p-5">
            <p className="text-sm text-muted-foreground mb-1">Success Rate</p>
            <p className="text-3xl font-bold text-foreground">
              {goals.length > 0 ? Math.round((completedGoals.length / goals.length) * 100) : 0}%
            </p>
          </div>
        </div>

        {/* Auto-sync Info Banner */}
        {activeGoals.some(g => g.category === 'weight') && latestWeight && (
          <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-4 mb-6">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center flex-shrink-0">
                <Scale className="w-5 h-5 text-blue-500" />
              </div>
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-foreground mb-1">Weight Goals Auto-Synced</h3>
                <p className="text-xs text-muted-foreground">
                  Your weight goals automatically update when you log weight on the Progress page. 
                  Latest weight: <span className="font-medium text-foreground">{latestWeight} kg</span>
                </p>
              </div>
            </div>
          </div>
        )}

        {/* Smart Reminders */}
        {reminders.length > 0 && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-5 mb-6">
            <h3 className="text-sm font-semibold text-foreground mb-3 flex items-center gap-2">
              <Bell className="w-5 h-5 text-amber-500" />
              Smart Reminders
            </h3>
            <div className="space-y-2">
              {reminders.map((reminder, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3 p-3 rounded-lg bg-card border border-border"
                >
                  <div className="w-8 h-8 rounded-lg bg-primary/10 flex items-center justify-center">
                    <Bell className="w-4 h-4 text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-foreground">{reminder.message}</p>
                    <p className="text-xs text-muted-foreground capitalize">{reminder.priority} priority</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Active Goals Section */}
        <div className="mb-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-foreground">Active Goals</h2>
            <button
              onClick={() => handleOpenDialog()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity text-sm font-medium"
            >
              <Plus className="w-4 h-4" />
              New Goal
            </button>
          </div>

          {isLoading ? (
            <div className="text-center py-12 text-muted-foreground">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
              <p className="text-sm">Loading goals...</p>
            </div>
          ) : activeGoals.length === 0 ? (
            <div className="text-center py-12 rounded-xl border border-dashed border-border bg-muted/20">
              <Target className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" />
              <p className="text-muted-foreground mb-4">No active goals yet</p>
              <button
                onClick={() => handleOpenDialog()}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity text-sm font-medium"
              >
                <Plus className="w-4 h-4" />
                Create Your First Goal
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {activeGoals.map((goal) => (
                <GoalCard key={goal._id} goal={goal} />
              ))}
            </div>
          )}
        </div>

        {/* Completed Goals Section */}
        {completedGoals.length > 0 && (
          <div>
            <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
              <Trophy className="w-5 h-5 text-green-500" />
              Completed Goals
            </h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {completedGoals.map((goal) => (
                <GoalCard key={goal._id} goal={goal} />
              ))}
            </div>
          </div>
        )}

        {/* Add/Edit Goal Dialog */}
        {showAddDialog && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-in fade-in duration-200"
            onClick={(e) => {
              if (e.target === e.currentTarget) handleCloseDialog()
            }}
          >
            <div className="bg-card rounded-xl border border-border max-w-lg w-full max-h-[90vh] overflow-y-auto p-6 animate-in zoom-in duration-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground">
                  {editingGoal ? 'Edit Goal' : 'Create New Goal'}
                </h3>
                <button
                  onClick={handleCloseDialog}
                  className="p-1 rounded-lg hover:bg-accent transition-colors"
                >
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Goal Title */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Goal Title *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Lose 10 kg, Exercise 30 min daily"
                    value={formData.title}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                    required
                  />
                </div>

                {/* Category */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Category
                  </label>
                  <div className="relative" ref={categoryDropdownRef}>
                    <button
                      type="button"
                      onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                      className="flex h-10 w-full items-center gap-2 rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                    >
                      {(() => {
                        const Icon = categoryConfig[formData.category]?.icon || Target
                        return <Icon className="w-4 h-4 text-muted-foreground" />
                      })()}
                      <span className="flex-1 text-left">{categoryConfig[formData.category]?.label || 'Select category'}</span>
                      <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${showCategoryDropdown ? 'rotate-180' : ''}`} />
                    </button>
                    
                    {showCategoryDropdown && (
                      <div className="absolute top-full left-0 right-0 mt-1 bg-background border border-input rounded-md shadow-lg z-50 max-h-60 overflow-y-auto">
                        {Object.entries(categoryConfig).map(([key, config]) => {
                          const Icon = config.icon
                          return (
                            <button
                              key={key}
                              type="button"
                              onClick={() => handleCategorySelect(key)}
                              className={`w-full flex items-center gap-2 px-3 py-2 text-sm hover:bg-accent transition-colors ${
                                formData.category === key ? 'bg-accent/50' : ''
                              }`}
                            >
                              <Icon className="w-4 h-4 text-muted-foreground" />
                              <span>{config.label}</span>
                            </button>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>

                {/* Target & Unit */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">
                      Target (optional)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      placeholder="e.g., 70"
                      value={formData.target}
                      onChange={(e) => setFormData({ ...formData, target: e.target.value })}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">
                      Unit (optional)
                    </label>
                    <select
                      value={formData.unit}
                      onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                    >
                      <option value="">Select unit</option>
                      {unitOptions.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {/* Current Progress */}
                {formData.target && (
                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">
                      Current Progress
                    </label>
                    <input
                      type="number"
                      placeholder="0"
                      value={formData.current}
                      onChange={(e) => setFormData({ ...formData, current: e.target.value })}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                    />
                  </div>
                )}

                {/* Dates */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">
                      Start Date *
                    </label>
                    <input
                      type="date"
                      value={formData.startDate}
                      onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                      required
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">
                      Deadline (optional)
                    </label>
                    <input
                      type="date"
                      value={formData.deadline}
                      onChange={(e) => setFormData({ ...formData, deadline: e.target.value })}
                      min={formData.startDate}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                    />
                  </div>
                </div>

                {/* Buttons */}
                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={handleCloseDialog}
                    className="flex-1 inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors"
                    disabled={isCreating || isUpdating}
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isCreating || isUpdating}
                    className="flex-1 inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isCreating || isUpdating ? 'Saving...' : editingGoal ? 'Update Goal' : 'Create Goal'}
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
