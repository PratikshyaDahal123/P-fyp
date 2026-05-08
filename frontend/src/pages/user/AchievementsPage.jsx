import { useState } from 'react'
import { 
  Trophy, Lock, Target, Flame, Award, Star, Droplet, Dumbbell, Moon, Utensils, 
  Plus, Trash2, Check, X, Calendar, TrendingUp, Edit2, CheckCircle2, Circle
} from 'lucide-react'
import UserLayout from '../../components/UserLayout'
import { useGetAchievementsQuery, useGetGoalsQuery, useCreateGoalMutation, useUpdateGoalMutation, useDeleteGoalMutation } from '../../services/goalsApi'

const ICON_MAP = {
  target: Target,
  flame: Flame,
  trophy: Trophy,
  droplet: Droplet,
  star: Star,
  dumbbell: Dumbbell,
  moon: Moon,
  utensils: Utensils,
  award: Award,
}

const COLOR_MAP = {
  primary: { text: 'text-primary', bg: 'bg-primary/10', border: 'border-primary/20' },
  orange:  { text: 'text-orange-500', bg: 'bg-orange-500/10', border: 'border-orange-500/20' },
  red:     { text: 'text-red-500', bg: 'bg-red-500/10', border: 'border-red-500/20' },
  blue:    { text: 'text-blue-500', bg: 'bg-blue-500/10', border: 'border-blue-500/20' },
  purple:  { text: 'text-purple-500', bg: 'bg-purple-500/10', border: 'border-purple-500/20' },
  green:   { text: 'text-green-500', bg: 'bg-green-500/10', border: 'border-green-500/20' },
  yellow:  { text: 'text-yellow-500', bg: 'bg-yellow-500/10', border: 'border-yellow-500/20' },
  emerald: { text: 'text-emerald-500', bg: 'bg-emerald-500/10', border: 'border-emerald-500/20' },
  amber:   { text: 'text-amber-500', bg: 'bg-amber-500/10', border: 'border-amber-500/20' },
  indigo:  { text: 'text-indigo-500', bg: 'bg-indigo-500/10', border: 'border-indigo-500/20' },
}

const GOAL_CATEGORIES = ['weight', 'nutrition', 'exercise', 'water', 'sleep', 'custom']

export default function AchievementsPage() {
  const [tab, setTab] = useState('achievements') // achievements | goals
  const [showGoalForm, setShowGoalForm] = useState(false)
  const [goalForm, setGoalForm] = useState({ title: '', category: 'custom', target: '', unit: '', deadline: '' })

  const { data: achievData, isLoading: loadingAch } = useGetAchievementsQuery()
  const { data: goalsData, isLoading: loadingGoals } = useGetGoalsQuery()
  const [createGoal, { isLoading: creating }] = useCreateGoalMutation()
  const [updateGoal] = useUpdateGoalMutation()
  const [deleteGoal] = useDeleteGoalMutation()

  const achievements = achievData?.data?.achievements || []
  const unlockedCount = achievData?.data?.unlockedCount || 0
  const totalCount = achievData?.data?.totalCount || 0
  const completionPercent = achievData?.data?.completionPercent || 0
  const goals = goalsData?.data || []

  const handleCreateGoal = async () => {
    if (!goalForm.title.trim()) {
      alert('Please enter a goal title')
      return
    }
    
    try {
      await createGoal({
        title: goalForm.title.trim(),
        category: goalForm.category,
        target: goalForm.target ? Number(goalForm.target) : undefined,
        unit: goalForm.unit.trim() || undefined,
        deadline: goalForm.deadline || undefined,
        startDate: new Date().toISOString().split('T')[0]
      }).unwrap()
      
      setGoalForm({ title: '', category: 'custom', target: '', unit: '', deadline: '' })
      setShowGoalForm(false)
    } catch (error) {
      console.error('Failed to create goal:', error)
      alert(error?.data?.message || 'Failed to create goal')
    }
  }

  const handleToggleGoal = async (goal) => {
    try {
      await updateGoal({ 
        id: goal._id, 
        isCompleted: !goal.isCompleted 
      }).unwrap()
    } catch (error) {
      console.error('Failed to update goal:', error)
    }
  }

  const handleDeleteGoal = async (goalId) => {
    if (!window.confirm('Are you sure you want to delete this goal?')) return
    
    try {
      await deleteGoal(goalId).unwrap()
    } catch (error) {
      console.error('Failed to delete goal:', error)
      alert(error?.data?.message || 'Failed to delete goal')
    }
  }

  return (
    <UserLayout>
      <div>
        {/* Page Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
            <Trophy className="w-7 h-7 text-primary" />
            Achievements & Goals
          </h1>
          <p className="text-sm text-muted-foreground">Track your milestones and set health targets</p>
        </div>

        {/* Stats Overview */}
        {tab === 'achievements' && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-sm text-muted-foreground mb-1">Unlocked</p>
              <p className="text-3xl font-bold text-primary">{unlockedCount}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-sm text-muted-foreground mb-1">Total Badges</p>
              <p className="text-3xl font-bold text-foreground">{totalCount}</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-5">
              <p className="text-sm text-muted-foreground mb-1">Completion</p>
              <p className="text-3xl font-bold text-accent">{completionPercent}%</p>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="flex gap-2 mb-6">
          <button onClick={() => setTab('achievements')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === 'achievements' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'
            }`}>
            <Trophy className="w-4 h-4" /> Achievements
          </button>
          <button onClick={() => setTab('goals')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
              tab === 'goals' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'
            }`}>
            <Target className="w-4 h-4" /> Goals
          </button>
        </div>

        {/* ─── ACHIEVEMENTS TAB ─── */}
        {tab === 'achievements' && (
          <>
            {/* Progress Bar Card */}
            <div className="rounded-xl border border-border bg-card p-6 mb-6">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-lg font-semibold text-foreground">Overall Progress</h2>
                <div className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-primary" />
                  <span className="text-2xl font-bold text-primary">{completionPercent}%</span>
                </div>
              </div>
              <div className="relative h-4 bg-muted rounded-full overflow-hidden">
                <div
                  className="absolute h-full bg-gradient-to-r from-primary via-accent to-primary transition-all duration-700"
                  style={{ width: `${completionPercent}%` }}
                />
              </div>
              <p className="text-sm text-muted-foreground mt-3 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />
                {unlockedCount} of {totalCount} achievements unlocked
              </p>
            </div>

            {loadingAch ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-sm text-muted-foreground">Loading achievements...</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {achievements.map((a) => {
                  const Icon = ICON_MAP[a.icon] || Award
                  const colors = COLOR_MAP[a.color] || COLOR_MAP.primary
                  const progress = a.total > 0 ? (a.progress / a.total) * 100 : 0
                  
                  return (
                    <div key={a.key}
                      className={`rounded-xl border ${colors.border} bg-card p-6 transition-all duration-200 ${
                        a.unlocked ? 'shadow-sm hover:shadow-md' : 'opacity-70'
                      }`}>
                      <div className="flex items-start gap-4">
                        <div className={`w-16 h-16 rounded-2xl flex items-center justify-center border ${colors.bg} ${colors.border}`}>
                          {a.unlocked ? (
                            <Icon className={`w-8 h-8 ${colors.text}`} />
                          ) : (
                            <Lock className="w-8 h-8 text-muted-foreground" />
                          )}
                        </div>
                        <div className="flex-1">
                          <h3 className="text-lg font-semibold text-foreground mb-1">{a.name}</h3>
                          <p className="text-sm text-muted-foreground mb-3">{a.description}</p>
                          {a.unlocked ? (
                            <div className={`flex items-center gap-2 text-sm font-medium ${colors.text}`}>
                              <CheckCircle2 className="w-4 h-4" />
                              <span>Achievement Unlocked!</span>
                            </div>
                          ) : (
                            <div>
                              <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
                                <span>Progress</span>
                                <span className="font-medium">{a.progress}/{a.total}</span>
                              </div>
                              <div className="relative h-2 bg-muted rounded-full overflow-hidden">
                                <div
                                  className={`absolute h-full transition-all duration-500 ${colors.text.replace('text', 'bg')}`}
                                  style={{ width: `${progress}%` }}
                                />
                              </div>
                              <p className="text-xs text-muted-foreground mt-1">{progress.toFixed(0)}% complete</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}

        {/* ─── GOALS TAB ─── */}
        {tab === 'goals' && (
          <>
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-lg font-semibold text-foreground">Your Health Goals</h2>
              <button onClick={() => setShowGoalForm(!showGoalForm)}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity">
                <Plus className="w-4 h-4" /> New Goal
              </button>
            </div>

            {/* Goal creation form */}
            {showGoalForm && (
              <div className="rounded-xl border border-border bg-card p-6 mb-6">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-md font-semibold text-foreground">Create New Goal</h3>
                  <button
                    onClick={() => setShowGoalForm(false)}
                    className="p-1 rounded-lg hover:bg-accent transition-colors"
                  >
                    <X className="w-5 h-5 text-muted-foreground" />
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2">
                    <label className="text-sm font-medium text-foreground mb-2 block">Goal Title *</label>
                    <input type="text" value={goalForm.title} onChange={(e) => setGoalForm({ ...goalForm, title: e.target.value })}
                      placeholder="e.g. Lose 5 kg by summer"
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">Category</label>
                    <select value={goalForm.category} onChange={(e) => setGoalForm({ ...goalForm, category: e.target.value })}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors">
                      {GOAL_CATEGORIES.map((c) => (
                        <option key={c} value={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">Deadline (optional)</label>
                    <input type="date" value={goalForm.deadline} onChange={(e) => setGoalForm({ ...goalForm, deadline: e.target.value })}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">Target (optional)</label>
                    <input type="number" value={goalForm.target} onChange={(e) => setGoalForm({ ...goalForm, target: e.target.value })}
                      placeholder="e.g. 70"
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                    />
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">Unit (optional)</label>
                    <input type="text" value={goalForm.unit} onChange={(e) => setGoalForm({ ...goalForm, unit: e.target.value })}
                      placeholder="e.g. kg, min, ml"
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                    />
                  </div>
                </div>
                <div className="flex gap-3 mt-6">
                  <button onClick={handleCreateGoal} disabled={!goalForm.title || creating}
                    className="flex-1 inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50 disabled:cursor-not-allowed">
                    {creating ? 'Creating...' : 'Create Goal'}
                  </button>
                  <button onClick={() => setShowGoalForm(false)}
                    className="flex-1 inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors">
                    Cancel
                  </button>
                </div>
              </div>
            )}

            {loadingGoals ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary mx-auto mb-4"></div>
                <p className="text-sm text-muted-foreground">Loading goals...</p>
              </div>
            ) : goals.length === 0 ? (
              <div className="rounded-xl border border-dashed border-border bg-card p-12 text-center">
                <Target className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
                <h3 className="text-lg font-semibold text-foreground mb-2">No goals yet</h3>
                <p className="text-sm text-muted-foreground mb-4">Set your first health goal to stay motivated!</p>
                <button onClick={() => setShowGoalForm(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg text-sm font-medium hover:opacity-90 transition-opacity">
                  <Plus className="w-4 h-4" /> Create Goal
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                {goals.map((g) => (
                  <div key={g._id} className={`rounded-xl border p-5 flex items-center gap-4 transition-all ${
                    g.isCompleted ? 'border-green-500/30 bg-green-500/5' : 'border-border bg-card hover:shadow-sm'
                  }`}>
                    <button onClick={() => handleToggleGoal(g)}
                      className={`w-9 h-9 rounded-full border-2 flex items-center justify-center flex-shrink-0 transition-all ${
                        g.isCompleted 
                          ? 'bg-green-500 border-green-500 text-white' 
                          : 'border-muted-foreground/30 hover:border-primary hover:bg-primary/5'
                      }`}>
                      {g.isCompleted && <Check className="w-5 h-5" />}
                    </button>
                    <div className="flex-1 min-w-0">
                      <p className={`font-medium text-base ${g.isCompleted ? 'text-muted-foreground line-through' : 'text-foreground'}`}>
                        {g.title}
                      </p>
                      <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1.5 flex-wrap">
                        <span className="px-2 py-0.5 rounded-md bg-muted capitalize font-medium">{g.category}</span>
                        {g.target && g.unit && <span className="flex items-center gap-1"><Target className="w-3 h-3" /> {g.target} {g.unit}</span>}
                        {g.deadline && <span className="flex items-center gap-1"><Calendar className="w-3 h-3" /> {new Date(g.deadline).toLocaleDateString()}</span>}
                      </div>
                    </div>
                    <button onClick={() => handleDeleteGoal(g._id)}
                      className="p-2 hover:bg-destructive/10 rounded-lg transition-colors flex-shrink-0 text-muted-foreground hover:text-destructive">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>
    </UserLayout>
  )
}
