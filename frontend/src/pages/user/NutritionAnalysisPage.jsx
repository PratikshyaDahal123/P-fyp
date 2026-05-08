import { useState } from 'react'
import { TrendingUp, AlertCircle, Sparkles, Trophy, Target, Lightbulb, ChefHat, RefreshCw, Utensils, Clock } from 'lucide-react'
import UserLayout from '../../components/UserLayout'
import { useGetNutritionBreakdownQuery, useGetNutrientAlertsQuery } from '../../services/nutritionApi'
import { useGetNutritionInsightsQuery, useGetMealRecommendationsQuery, useGetQuickTipQuery } from '../../services/aiInsightsApi'

export default function NutritionAnalysisPage() {
  const [period, setPeriod] = useState('week') // day, week, month
  const [showMealRecs, setShowMealRecs] = useState(false)

  // Calculate date range based on period
  const getDateRange = () => {
    const endDate = new Date()
    const startDate = new Date()
    if (period === 'day') {
      startDate.setHours(0, 0, 0, 0)
    } else if (period === 'week') {
      startDate.setDate(startDate.getDate() - 7)
    } else {
      startDate.setMonth(startDate.getMonth() - 1)
    }
    return {
      startDate: startDate.toISOString().split('T')[0],
      endDate: endDate.toISOString().split('T')[0]
    }
  }

  const today = new Date().toISOString().split('T')[0]
  // eslint-disable-next-line no-unused-vars
  const { data: nutritionData } = useGetNutritionBreakdownQuery(getDateRange())
  const { data: alertsData } = useGetNutrientAlertsQuery({ date: today })
  
  // AI Insights queries
  const { data: insightsData, isLoading: insightsLoading, refetch: refetchInsights } = useGetNutritionInsightsQuery({ period })
  const { data: mealRecsData, isLoading: mealRecsLoading } = useGetMealRecommendationsQuery({ period }, { skip: !showMealRecs })
  const { data: quickTipData, refetch: refetchTip } = useGetQuickTipQuery()

  const alerts = alertsData?.data?.alerts || []
  const nutritionScore = alertsData?.data?.nutritionScore ?? null
  const hasImbalance = alertsData?.data?.hasImbalance || false
  
  // AI Insights data
  const aiInsights = insightsData?.data || null
  const mealRecs = mealRecsData?.data || null
  const quickTip = quickTipData?.data || null

  // Icon mapping for insights
  const getInsightIcon = (icon) => {
    switch (icon) {
      case 'trophy': return <Trophy className="w-5 h-5" />
      case 'target': return <Target className="w-5 h-5" />
      case 'alert-triangle': return <AlertCircle className="w-5 h-5" />
      case 'lightbulb': return <Lightbulb className="w-5 h-5" />
      default: return <Sparkles className="w-5 h-5" />
    }
  }

  const getInsightColor = (type) => {
    switch (type) {
      case 'strength': return 'text-green-500 bg-green-500/10'
      case 'improvement': return 'text-blue-500 bg-blue-500/10'
      case 'warning': return 'text-orange-500 bg-orange-500/10'
      case 'tip': return 'text-purple-500 bg-purple-500/10'
      default: return 'text-primary bg-primary/10'
    }
  }

  // Macros from alerts (protein, carbs, fat)
  const macroKeys = ['protein', 'carbs', 'fat']
  const macroData = {}
  for (const key of macroKeys) {
    const a = alerts.find((x) => x.nutrient === key)
    macroData[key] = a
      ? { current: Math.round(a.current), target: a.target, percentage: a.percentage }
      : { current: 0, target: 0, percentage: 0 }
  }

  // Other nutrients for the micronutrient / detail cards
  const micronutrients = alerts
    .filter((a) => !macroKeys.includes(a.nutrient))
    .map((a) => ({
      name: a.label,
      current: Math.round(a.current),
      target: a.target,
      unit: a.unit,
      status: a.status === 'good' ? 'good' : 'low',
      message: a.message,
    }))

  return (
    <UserLayout>
      <div>
        {/* Page Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Nutrition Analysis</h1>
          <p className="text-sm text-muted-foreground">Track your nutrient intake</p>
        </div>
        {/* Period Selector */}
        <div className="flex gap-2 mb-6 p-1 bg-muted rounded-lg w-fit">
          {[
            { value: 'day', label: 'Today' },
            { value: 'week', label: 'This Week' },
            { value: 'month', label: 'This Month' },
          ].map((p) => (
            <button
              key={p.value}
              onClick={() => setPeriod(p.value)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-150 ${
                period === p.value
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Macronutrients */}
        <div className="rounded-xl border border-border bg-card p-6 mb-6">
          <h2 className="text-lg font-semibold text-foreground mb-6">Macronutrients</h2>
          <div className="space-y-6">
            {Object.entries(macroData).map(([name, data]) => (
              <div key={name}>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-foreground capitalize">{name}</span>
                  <span className="text-sm text-muted-foreground">
                    {data.current}g / {data.target}g
                  </span>
                </div>
                <div className="relative h-3 bg-muted rounded-full overflow-hidden">
                  <div
                    className={`absolute h-full transition-all duration-500 ${
                      name === 'protein'
                        ? 'bg-primary'
                        : name === 'carbs'
                        ? 'bg-accent'
                        : 'bg-orange-500'
                    }`}
                    style={{ width: `${data.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Micronutrients */}
        <div className="rounded-xl border border-border bg-card p-6 mb-6">
          <h2 className="text-lg font-semibold text-foreground mb-6">Micronutrients</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {micronutrients.map((nutrient, i) => {
              const percentage = (nutrient.current / nutrient.target) * 100
              return (
                <div key={i} className="p-4 rounded-lg bg-muted/50 border border-border">
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <p className="font-medium text-foreground">{nutrient.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {nutrient.current} / {nutrient.target} {nutrient.unit}
                      </p>
                    </div>
                    {nutrient.status === 'low' && (
                      <AlertCircle className="w-4 h-4 text-orange-500" />
                    )}
                  </div>
                  <div className="relative h-2 bg-muted rounded-full overflow-hidden">
                    <div
                      className={`absolute h-full transition-all duration-500 ${
                        nutrient.status === 'good' ? 'bg-primary' : 'bg-orange-500'
                      }`}
                      style={{ width: `${Math.min(percentage, 100)}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Nutrient Imbalance Alerts */}
        {hasImbalance && (
          <div className="rounded-xl border border-orange-500/30 bg-orange-500/5 p-6 mb-6">
            <div className="flex items-center gap-2 mb-4">
              <AlertCircle className="w-5 h-5 text-orange-500" />
              <h2 className="text-lg font-semibold text-foreground">Nutrient Imbalance Alerts</h2>
            </div>
            <div className="space-y-3">
              {alerts.filter((a) => a.status !== 'good').map((a, i) => (
                <div key={i} className="flex items-start gap-3 p-3 rounded-lg bg-background border border-border">
                  <div className={`mt-0.5 w-2 h-2 rounded-full flex-shrink-0 ${
                    a.status === 'high' ? 'bg-red-500' : a.status === 'low' ? 'bg-orange-500' : 'bg-yellow-500'
                  }`} />
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {a.label}: {a.current}{a.unit} / {a.target}{a.unit}
                      <span className={`ml-2 text-xs px-2 py-0.5 rounded-full ${
                        a.status === 'high' ? 'bg-red-500/10 text-red-500'
                          : a.status === 'low' ? 'bg-orange-500/10 text-orange-500'
                          : 'bg-yellow-500/10 text-yellow-500'
                      }`}>{a.status}</span>
                    </p>
                    {a.message && <p className="text-xs text-muted-foreground mt-1">{a.message}</p>}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Nutrition Score */}
        <div className="rounded-xl border border-border bg-card p-6 mb-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Nutrition Score</h2>
          <div className="flex items-center gap-6">
            <div className="relative w-32 h-32">
              <svg className="w-full h-full transform -rotate-90">
                <circle cx="64" cy="64" r="56" fill="none" stroke="currentColor" strokeWidth="8" className="text-muted" />
                <circle cx="64" cy="64" r="56" fill="none" stroke="currentColor" strokeWidth="8" className={`${
                  (nutritionScore ?? 0) >= 70 ? 'text-primary' : (nutritionScore ?? 0) >= 40 ? 'text-yellow-500' : 'text-red-500'
                } transition-all duration-500`} strokeDasharray={`${((nutritionScore ?? 0) / 100) * 352} 352`} />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <p className="text-3xl font-bold text-foreground">{nutritionScore ?? '--'}</p>
                  <p className="text-xs text-muted-foreground">out of 100</p>
                </div>
              </div>
            </div>
            <div className="flex-1">
              <p className="text-sm text-muted-foreground mb-3">
                {nutritionScore === null
                  ? 'Log meals to see your nutrition score.'
                  : nutritionScore >= 80
                  ? 'Great job! Your nutrition is well balanced.'
                  : nutritionScore >= 60
                  ? 'Your nutrition is decent. Check the alerts above for improvements.'
                  : 'Your nutrient balance needs attention. Review the alerts above.'}
              </p>
              {hasImbalance && (
                <div className="flex items-center gap-2 text-sm text-orange-500">
                  <AlertCircle className="w-4 h-4" />
                  <span>{alerts.filter((a) => a.status !== 'good').length} nutrient(s) need attention</span>
                </div>
              )}
              {!hasImbalance && nutritionScore !== null && (
                <div className="flex items-center gap-2 text-sm text-primary">
                  <TrendingUp className="w-4 h-4" />
                  <span>All nutrients within healthy range</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Quick AI Tip */}
        {quickTip && (
          <div className="rounded-xl border border-purple-500/30 bg-gradient-to-r from-purple-500/5 to-blue-500/5 p-4 mb-6">
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 w-10 h-10 rounded-full bg-purple-500/10 flex items-center justify-center text-2xl">
                {quickTip.emoji}
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">{quickTip.tip}</p>
                <p className="text-xs text-muted-foreground mt-1 capitalize">{quickTip.category} • {quickTip.timeOfDay}</p>
              </div>
              <button
                onClick={() => refetchTip()}
                className="p-2 rounded-lg hover:bg-muted transition-colors"
                title="Get new tip"
              >
                <RefreshCw className="w-4 h-4 text-muted-foreground" />
              </button>
            </div>
          </div>
        )}

        {/* AI-Powered Insights */}
        <div className="rounded-xl border border-border bg-card p-6 mb-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-purple-500" />
              <h2 className="text-lg font-semibold text-foreground">AI Nutrition Insights</h2>
            </div>
            <button
              onClick={() => refetchInsights()}
              disabled={insightsLoading}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-purple-500/10 text-purple-500 hover:bg-purple-500/20 transition-colors text-sm font-medium disabled:opacity-50"
            >
              <RefreshCw className={`w-4 h-4 ${insightsLoading ? 'animate-spin' : ''}`} />
              Refresh
            </button>
          </div>

          {insightsLoading ? (
            <div className="flex items-center justify-center py-12">
              <div className="flex flex-col items-center gap-3">
                <Sparkles className="w-8 h-8 text-purple-500 animate-pulse" />
                <p className="text-sm text-muted-foreground">Analyzing your nutrition data...</p>
              </div>
            </div>
          ) : aiInsights ? (
            <div className="space-y-6">
              {/* AI Score & Summary */}
              {aiInsights.overallScore !== undefined && (
                <div className="flex items-start gap-4 p-4 rounded-lg bg-gradient-to-r from-purple-500/5 to-blue-500/5 border border-purple-500/20">
                  <div className="flex-shrink-0">
                    <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-blue-500 flex items-center justify-center">
                      <span className="text-xl font-bold text-white">{aiInsights.overallScore}</span>
                    </div>
                    <p className="text-xs text-center text-muted-foreground mt-1">{aiInsights.scoreLabel}</p>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-foreground">{aiInsights.summary}</p>
                    {aiInsights.topStrength && (
                      <div className="flex items-center gap-2 mt-2 text-xs text-green-500">
                        <Trophy className="w-3 h-3" />
                        <span>{aiInsights.topStrength}</span>
                      </div>
                    )}
                    {aiInsights.topPriority && (
                      <div className="flex items-center gap-2 mt-1 text-xs text-orange-500">
                        <Target className="w-3 h-3" />
                        <span>Focus: {aiInsights.topPriority}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Insights List */}
              {aiInsights.insights && aiInsights.insights.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {aiInsights.insights.map((insight, i) => (
                    <div
                      key={i}
                      className="p-4 rounded-lg border border-border bg-muted/30 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-start gap-3">
                        <div className={`flex-shrink-0 p-2 rounded-lg ${getInsightColor(insight.type)}`}>
                          {getInsightIcon(insight.icon)}
                        </div>
                        <div>
                          <p className="text-sm font-medium text-foreground">{insight.title}</p>
                          <p className="text-xs text-muted-foreground mt-1">{insight.description}</p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Meal Suggestion */}
              {aiInsights.mealSuggestion && (
                <div className="p-4 rounded-lg border border-green-500/30 bg-green-500/5">
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0 p-2 rounded-lg bg-green-500/10 text-green-500">
                      <ChefHat className="w-5 h-5" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-foreground">
                        Suggested {aiInsights.mealSuggestion.meal}
                      </p>
                      <p className="text-sm text-foreground mt-1">{aiInsights.mealSuggestion.suggestion}</p>
                      <p className="text-xs text-muted-foreground mt-1">{aiInsights.mealSuggestion.reason}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="text-center py-8">
              <Sparkles className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="text-sm text-muted-foreground">
                Log meals to get AI-powered nutrition insights
              </p>
            </div>
          )}
        </div>

        {/* AI Meal Recommendations */}
        <div className="rounded-xl border border-border bg-card p-6 mb-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Utensils className="w-5 h-5 text-green-500" />
              <h2 className="text-lg font-semibold text-foreground">Meal Recommendations</h2>
            </div>
            <button
              onClick={() => setShowMealRecs(!showMealRecs)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-green-500/10 text-green-500 hover:bg-green-500/20 transition-colors text-sm font-medium"
            >
              {showMealRecs ? 'Hide' : 'Show'} Recommendations
            </button>
          </div>

          {showMealRecs && (
            <>
              {mealRecsLoading ? (
                <div className="flex items-center justify-center py-8">
                  <div className="flex flex-col items-center gap-3">
                    <ChefHat className="w-8 h-8 text-green-500 animate-pulse" />
                    <p className="text-sm text-muted-foreground">Generating personalized meals...</p>
                  </div>
                </div>
              ) : mealRecs && mealRecs.recommendations ? (
                <div className="space-y-4">
                  {/* Nutrient Gaps */}
                  {mealRecs.gaps && mealRecs.gaps.length > 0 && (
                    <div className="flex flex-wrap gap-2 mb-4">
                      <span className="text-xs text-muted-foreground">Addressing gaps:</span>
                      {mealRecs.gaps.map((gap, i) => (
                        <span key={i} className="px-2 py-1 rounded-full bg-orange-500/10 text-orange-500 text-xs">
                          {gap}
                        </span>
                      ))}
                    </div>
                  )}

                  {/* Meal Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                    {mealRecs.recommendations.map((meal, i) => (
                      <div key={i} className="p-4 rounded-lg border border-border bg-muted/30 hover:shadow-md transition-all">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary capitalize">
                            {meal.mealType}
                          </span>
                          {meal.prepTime && (
                            <span className="flex items-center gap-1 text-xs text-muted-foreground">
                              <Clock className="w-3 h-3" />
                              {meal.prepTime}
                            </span>
                          )}
                        </div>
                        <h3 className="font-medium text-foreground mb-1">{meal.name}</h3>
                        <p className="text-xs text-muted-foreground mb-3">{meal.description}</p>
                        
                        {/* Nutrition Info */}
                        {meal.estimatedNutrition && (
                          <div className="grid grid-cols-4 gap-2 mb-3">
                            <div className="text-center">
                              <p className="text-xs text-muted-foreground">Cal</p>
                              <p className="text-sm font-medium text-foreground">{meal.estimatedNutrition.calories}</p>
                            </div>
                            <div className="text-center">
                              <p className="text-xs text-muted-foreground">Pro</p>
                              <p className="text-sm font-medium text-foreground">{meal.estimatedNutrition.protein}g</p>
                            </div>
                            <div className="text-center">
                              <p className="text-xs text-muted-foreground">Carb</p>
                              <p className="text-sm font-medium text-foreground">{meal.estimatedNutrition.carbs}g</p>
                            </div>
                            <div className="text-center">
                              <p className="text-xs text-muted-foreground">Fat</p>
                              <p className="text-sm font-medium text-foreground">{meal.estimatedNutrition.fat}g</p>
                            </div>
                          </div>
                        )}

                        {/* Tags */}
                        {meal.tags && meal.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1">
                            {meal.tags.map((tag, j) => (
                              <span key={j} className="px-2 py-0.5 rounded bg-muted text-xs text-muted-foreground">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    ))}
                  </div>

                  {/* Tips */}
                  {mealRecs.tips && mealRecs.tips.length > 0 && (
                    <div className="mt-4 p-3 rounded-lg bg-muted/50">
                      <p className="text-xs font-medium text-foreground mb-2">💡 Meal Prep Tips</p>
                      <ul className="space-y-1">
                        {mealRecs.tips.map((tip, i) => (
                          <li key={i} className="text-xs text-muted-foreground">• {tip}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              ) : (
                <p className="text-sm text-muted-foreground text-center py-4">
                  Click "Show Recommendations" to get AI-powered meal suggestions.
                </p>
              )}
            </>
          )}
        </div>
      </div>
    </UserLayout>
  )
}
