import { createElement } from 'react'
import { Link } from 'react-router-dom'
import { 
  Droplet, TrendingUp, TrendingDown, Apple, Dumbbell, 
  Bell, Trophy, Flame, Target, Zap, ChevronRight, Award, Activity, Plus, Sparkles
} from 'lucide-react'
import { useSelector } from 'react-redux'
import { selectUser } from '../../store/authSlice'
import UserLayout from '../../components/UserLayout'
import ModernChart from '../../components/ModernChart'
import { useGetNutritionBreakdownQuery } from '../../services/nutritionApi'
import { useGetWaterQuery, useGetNotificationsQuery, useGetLifestyleSummaryQuery } from '../../services/lifestyleApi'

// Animated progress ring component
const ProgressRing = ({ progress, size = 120, strokeWidth = 8, color = 'primary', children }) => {
  const radius = (size - strokeWidth) / 2
  const circumference = radius * 2 * Math.PI
  const offset = circumference - (Math.min(progress, 100) / 100) * circumference
  
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg className="w-full h-full transform -rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-muted/30"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          className={`text-${color} transition-all duration-1000 ease-out`}
          style={{ strokeDasharray: circumference, strokeDashoffset: offset }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        {children}
      </div>
    </div>
  )
}

// Mini bar chart for weekly trends
const MiniBarChart = ({ data, maxValue, color = 'primary' }) => {
  const max = maxValue || Math.max(...data, 1)
  return (
    <div className="flex items-end gap-1 h-16">
      {data.map((value, i) => (
        <div
          key={i}
          className={`flex-1 bg-${color} rounded-t transition-all duration-500 ease-out opacity-70 hover:opacity-100`}
          style={{ 
            height: `${(value / max) * 100}%`,
            animationDelay: `${i * 100}ms`
          }}
        />
      ))}
    </div>
  )
}

// Stat card with animation
const StatCard = ({ icon: Icon, label, value, subtext, trend, color = 'primary', delay = 0 }) => (
  <div 
    className="group relative overflow-hidden rounded-2xl border border-border bg-card p-5 transition-all duration-300 hover:shadow-lg hover:shadow-primary/5 hover:-translate-y-1"
    style={{ animationDelay: `${delay}ms` }}
  >
    <div className={`absolute top-0 right-0 w-32 h-32 bg-gradient-to-bl from-${color}/10 to-transparent rounded-full -mr-16 -mt-16 transition-transform duration-500 group-hover:scale-150`} />
    <div className="relative">
      <div className={`w-10 h-10 rounded-xl bg-${color}/10 flex items-center justify-center mb-3`}>
        {createElement(Icon, { className: `w-5 h-5 text-${color}` })}
      </div>
      <p className="text-xs text-muted-foreground uppercase tracking-wider mb-1">{label}</p>
      <div className="flex items-end gap-2">
        <p className="text-2xl font-bold text-foreground">{value}</p>
        {trend && (
          <span className={`text-xs font-medium ${trend > 0 ? 'text-green-500' : trend < 0 ? 'text-red-500' : 'text-muted-foreground'}`}>
            {trend > 0 ? '+' : ''}{trend}%
          </span>
        )}
      </div>
      {subtext && <p className="text-xs text-muted-foreground mt-1">{subtext}</p>}
    </div>
  </div>
)

export default function DashboardPage() {
  const user = useSelector(selectUser)
  
  const today = new Date().toISOString().split('T')[0]
  
  // Add refetchOnMountOrArgChange and refetchOnFocus for real-time updates
  const { data: nutritionData, error: nutritionError } = useGetNutritionBreakdownQuery(
    { date: today }, 
    { 
      refetchOnMountOrArgChange: true,
      refetchOnFocus: true
    }
  )
  
  // Debug logs
  console.log('Dashboard - Today:', today)
  console.log('Dashboard - Nutrition Data:', nutritionData)
  console.log('Dashboard - Nutrition Error:', nutritionError)
  const { data: waterData } = useGetWaterQuery(
    { date: today }, 
    { 
      refetchOnMountOrArgChange: true,
      refetchOnFocus: true
    }
  )
  const { data: notifData } = useGetNotificationsQuery(
    undefined,
    { 
      refetchOnMountOrArgChange: true,
      refetchOnFocus: true
    }
  )
  const { data: summaryData, error: summaryError } = useGetLifestyleSummaryQuery(
    { days: 7 },
    { 
      refetchOnMountOrArgChange: true,
      refetchOnFocus: true
    }
  )

  const notifications = notifData?.data?.notifications || []
  const summary = summaryData?.data || null

  // Debug logs
  console.log('Dashboard - Summary Data:', summaryData)
  console.log('Dashboard - Summary Error:', summaryError)
  console.log('Dashboard - Daily Timeline:', summary?.dailyTimeline)

  const calories = {
    consumed: nutritionData?.data?.dailyTotals?.calories || 0,
    goal: user?.dailyCalorieGoal || 2000
  }
  
  const macros = {
    protein: nutritionData?.data?.dailyTotals?.protein || 0,
    carbs: nutritionData?.data?.dailyTotals?.carbs || 0,
    fats: nutritionData?.data?.dailyTotals?.fat || 0
  }
  
  const water = {
    consumed: Math.round((waterData?.data?.totalIntake || 0) / 250), // Convert ml to glasses
    goal: user?.dailyWaterGoal || 8
  }

  const calorieProgress = (calories.consumed / calories.goal) * 100
  const waterProgress = (water.consumed / water.goal) * 100

  // Weekly data for charts
  const weeklyCalories = summary?.dailyTimeline?.map(d => d.calories || 0) || [0, 0, 0, 0, 0, 0, 0]
  const weeklyWater = summary?.dailyTimeline?.map(d => Math.round((d.water || 0) / 250)) || [0, 0, 0, 0, 0, 0, 0]  // Convert ml to glasses
  const weeklyExercise = summary?.dailyTimeline?.map(d => d.exercise || 0) || [0, 0, 0, 0, 0, 0, 0]


  // Calculate streaks and achievements
  // For now, show days logged in the last 7 days (streak should come from achievements API in future)
  const currentStreak = summary?.nutrition?.daysLogged || 0
  const goalsHitThisWeek = (summary?.nutrition?.calGoalHitDays || 0) + (summary?.water?.goalHitDays || 0)

  const greeting = () => {
    const hour = new Date().getHours()
    if (hour < 12) return 'Good morning'
    if (hour < 18) return 'Good afternoon'
    return 'Good evening'
  }

  const handleToggleAI = () => {
    window.dispatchEvent(new CustomEvent('toggleChat'))
  }

  return (
    <UserLayout>
      {/* Header */}
      <div className="mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-sm text-muted-foreground mb-1">
              {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
            </p>
            <h1 className="text-3xl font-bold text-foreground">
              {greeting()}, {user?.name?.split(' ')[0] || 'there'}! 👋
            </h1>
            <p className="text-muted-foreground mt-2">Here's your health overview for today.</p>
          </div>

          <button
            type="button"
            onClick={handleToggleAI}
            className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-card px-4 py-2 text-sm font-medium text-foreground shadow-sm transition-colors hover:bg-muted/60"
          >
            <Sparkles className="w-4 h-4 text-primary" />
            AI Assistant
          </button>
        </div>
      </div>

      {/* Analytics Overview */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-100">
        <StatCard 
          icon={Flame} 
          label="Calories" 
          value={`${calories.consumed}`}
          subtext={`of ${calories.goal} kcal goal`}
          color="primary"
          delay={0}
        />
        <StatCard 
          icon={Droplet} 
          label="Hydration" 
          value={`${water.consumed}/${water.goal}`}
          subtext="glasses today"
          color="primary"
          delay={100}
        />
        <StatCard 
          icon={Trophy} 
          label="Streak" 
          value={`${currentStreak}`}
          subtext="days logging"
          trend={currentStreak > 0 ? 5 : 0}
          color="accent"
          delay={200}
        />
        <StatCard 
          icon={Target} 
          label="Goals Hit" 
          value={`${goalsHitThisWeek}`}
          subtext="this week"
          color="primary"
          delay={300}
        />
      </div>

      {/* Main Dashboard Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-200">
        {/* Calorie & Macro Progress */}
        <div className="lg:col-span-2 rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h2 className="text-lg font-semibold text-foreground">Today's Progress</h2>
              <p className="text-sm text-muted-foreground">Track your daily nutrition</p>
            </div>
            <Link to="/food-log" className="text-sm text-primary hover:underline flex items-center gap-1">
              View Details <ChevronRight className="w-4 h-4" />
            </Link>
          </div>

          <div className="flex flex-col md:flex-row items-center gap-8">
            {/* Main calorie ring */}
            <ProgressRing progress={calorieProgress} size={160} strokeWidth={12} color="primary">
              <div className="text-center">
                <p className="text-3xl font-bold text-foreground">{Math.round(calorieProgress)}%</p>
                <p className="text-xs text-muted-foreground">of daily goal</p>
              </div>
            </ProgressRing>

            {/* Macro breakdown */}
            <div className="flex-1 w-full space-y-4">
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-foreground font-medium">Protein</span>
                  <span className="text-muted-foreground">{macros.protein}g / 120g</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-primary to-primary/70 rounded-full transition-all duration-1000"
                    style={{ width: `${Math.min((macros.protein / 120) * 100, 100)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-foreground font-medium">Carbs</span>
                  <span className="text-muted-foreground">{macros.carbs}g / 250g</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-accent to-accent/70 rounded-full transition-all duration-1000"
                    style={{ width: `${Math.min((macros.carbs / 250) * 100, 100)}%` }}
                  />
                </div>
              </div>
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-foreground font-medium">Fats</span>
                  <span className="text-muted-foreground">{macros.fats}g / 70g</span>
                </div>
                <div className="h-2 bg-muted rounded-full overflow-hidden">
                  <div 
                    className="h-full bg-gradient-to-r from-orange-500 to-orange-400 rounded-full transition-all duration-1000"
                    style={{ width: `${Math.min((macros.fats / 70) * 100, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Water Progress */}
        <div className="rounded-2xl border border-border bg-card p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-foreground">Hydration</h2>
            <Link to="/water-tracking" className="text-primary hover:text-primary/80">
              <Plus className="w-5 h-5" />
            </Link>
          </div>

          <div className="flex flex-col items-center">
            <ProgressRing progress={waterProgress} size={140} strokeWidth={10} color="primary">
              <div className="text-center">
                <Droplet className="w-8 h-8 text-primary mx-auto mb-1" />
                <p className="text-2xl font-bold text-foreground">{water.consumed}</p>
                <p className="text-xs text-muted-foreground">of {water.goal}</p>
              </div>
            </ProgressRing>

            <div className="mt-4 flex gap-2">
              {Array.from({ length: water.goal }).map((_, i) => (
                <div
                  key={i}
                  className={`w-3 h-8 rounded-full transition-all duration-300 ${
                    i < water.consumed 
                      ? 'bg-primary shadow-sm shadow-primary/30' 
                      : 'bg-muted'
                  }`}
                  style={{ animationDelay: `${i * 50}ms` }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Weekly Analytics Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-300">
        <ModernChart
          data={weeklyCalories}
          title="Weekly Calories"
          color="#8B5CF6"
          unit=" kcal"
          type="bar"
          showTrend={true}
        />

        <ModernChart
          data={weeklyWater}
          title="Weekly Hydration"
          color="#3B82F6"
          unit=" glasses"
          type="bar"
          showTrend={true}
        />
      </div>

      {/* Exercise Chart - Full Width */}
      <div className="mt-8 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-400">
        <ModernChart
          data={weeklyExercise}
          title="Weekly Exercise"
          color="#10B981"
          unit=" min"
          type="line"
          goal={30}
          showTrend={true}
        />
      </div>

      {/* Weekly Summary Scores */}
      {summary && (
        <div className="mt-6 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-400">
          <div className="rounded-2xl border border-border bg-gradient-to-br from-card to-primary/5 p-6">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-lg font-semibold text-foreground">Weekly Performance</h2>
                <p className="text-sm text-muted-foreground">
                  {summary.period?.startDate} — {summary.period?.endDate}
                </p>
              </div>
              <Link to="/progress" className="text-sm text-primary hover:underline flex items-center gap-1">
                Full Report <ChevronRight className="w-4 h-4" />
              </Link>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: 'Overall Score', value: summary.scores?.overallScore || 0, icon: Award },
                { label: 'Logging', value: summary.scores?.loggingConsistency || 0, icon: Apple },
                { label: 'Hydration', value: summary.scores?.waterConsistency || 0, icon: Droplet },
                { label: 'Exercise', value: summary.scores?.exerciseScore || 0, icon: Dumbbell },
              ].map((item) => (
                <div key={item.label} className="relative">
                  <div className="flex flex-col items-center p-4 rounded-xl bg-card/50 backdrop-blur border border-border/50">
                    <ProgressRing progress={item.value} size={80} strokeWidth={6} color={item.value >= 70 ? 'primary' : 'accent'}>
                      <item.icon className={`w-5 h-5 ${item.value >= 70 ? 'text-primary' : 'text-accent'}`} />
                    </ProgressRing>
                    <p className={`text-xl font-bold mt-2 ${item.value >= 70 ? 'text-green-500' : 'text-orange-500'}`}>
                      {item.value}%
                    </p>
                    <p className="text-xs text-muted-foreground">{item.label}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Weight trend if available */}
            {summary.weight && (
              <div className="mt-6 pt-6 border-t border-border/50">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {summary.weight.change <= 0 ? (
                      <TrendingDown className="w-6 h-6 text-green-500" />
                    ) : (
                      <TrendingUp className="w-6 h-6 text-orange-500" />
                    )}
                    <div>
                      <p className="text-sm font-medium text-foreground">Weight Trend</p>
                      <p className="text-xs text-muted-foreground">{summary.weight.entries} weigh-ins this week</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold text-foreground">{summary.weight.latest} kg</p>
                    <p className={`text-sm font-medium ${summary.weight.change <= 0 ? 'text-green-500' : 'text-orange-500'}`}>
                      {summary.weight.change > 0 ? '+' : ''}{summary.weight.change} kg
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Notifications/Achievements Section */}
      {notifications.length > 0 && (
        <div className="mt-6 rounded-2xl border border-border bg-card p-6 animate-in fade-in slide-in-from-bottom-4 duration-500 delay-500">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
              <Bell className="w-5 h-5 text-primary" />
              Recent Achievements
            </h2>
            <span className="px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium">
              {notifications.length} new
            </span>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {notifications.slice(0, 6).map((n, i) => {
              const iconMap = {
                target: Target,
                droplet: Droplet,
                dumbbell: Dumbbell,
                flame: Flame,
                trophy: Trophy,
                'trending-down': TrendingDown,
                'trending-up': TrendingUp,
                zap: Zap,
                bell: Bell,
              }
              const colorMap = {
                achievement: 'from-green-500/10 to-green-500/5 border-green-500/20',
                milestone: 'from-primary/10 to-primary/5 border-primary/20',
                progress: 'from-blue-500/10 to-blue-500/5 border-blue-500/20',
                reminder: 'from-orange-500/10 to-orange-500/5 border-orange-500/20',
              }
              const Icon = iconMap[n.icon] || Bell
              
              return (
                <div 
                  key={i} 
                  className={`flex items-start gap-3 p-4 rounded-xl bg-gradient-to-br border transition-all duration-300 hover:shadow-md ${colorMap[n.type] || 'from-muted/50 to-muted/30 border-border'}`}
                >
                  <div className="mt-0.5 flex-shrink-0">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground">{n.title}</p>
                    <p className="text-xs text-muted-foreground mt-0.5 line-clamp-2">{n.message}</p>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      )}
    </UserLayout>
  )
}
