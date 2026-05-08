import { useState } from 'react'
import { 
  Calendar, ShoppingCart, Lightbulb, TrendingUp, TrendingDown,
  Plus, X, Trash2, Utensils,
  Coffee, UtensilsCrossed, Apple, Sparkles, Leaf, Fish, Drumstick, Salad, Loader2
} from 'lucide-react'
import UserLayout from '../../components/UserLayout'
import Toast from '../../components/Toast'
import { useGetAdaptiveRecommendationsQuery } from '../../services/nutritionApi'
import { useGenerateMealPlanMutation } from '../../services/aiInsightsApi'

const DAYS_OF_WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const MEAL_TYPES = ['Breakfast', 'Lunch', 'Dinner', 'Snack']

const DIET_TYPES = [
  { value: 'balanced', label: 'Balanced', icon: Salad, description: 'Mix of all food groups' },
  { value: 'vegetarian', label: 'Vegetarian', icon: Leaf, description: 'No meat or fish, eggs & dairy OK' },
  { value: 'vegan', label: 'Vegan', icon: Leaf, description: 'No animal products' },
  { value: 'non-veg', label: 'Non-Vegetarian', icon: Drumstick, description: 'Includes meat, poultry, fish' },
  { value: 'pescatarian', label: 'Pescatarian', icon: Fish, description: 'Fish OK, no meat' },
  { value: 'keto', label: 'Keto', icon: Drumstick, description: 'Very low carb, high fat' },
]

const CUISINE_OPTIONS = ['Indian', 'Mediterranean', 'Asian', 'Mexican', 'Italian', 'American', 'Middle Eastern']
const ALLERGY_OPTIONS = ['Gluten', 'Dairy', 'Nuts', 'Soy', 'Eggs', 'Shellfish', 'Peanuts']

export default function MealPlansPage() {
  const [activeSection, setActiveSection] = useState('plans') // plans, grocery, recommendations
  const [mealPlans, setMealPlans] = useState({}) // { day: { mealType: { name, calories, notes } } }
  const [showAddMeal, setShowAddMeal] = useState(null) // { day, mealType }
  const [mealForm, setMealForm] = useState({ name: '', calories: '', notes: '' })
  
  // AI Meal Plan Generator state
  const [showGenerator, setShowGenerator] = useState(false)
  const [generatorPrefs, setGeneratorPrefs] = useState({
    dietType: 'balanced',
    mealsPerDay: 3,
    includeSnacks: true,
    cuisinePreferences: [],
    allergies: [],
    budgetLevel: 'medium',
    cookingTime: 'medium',
    days: 7,
  })
  const [generatedPlan, setGeneratedPlan] = useState(null)
  const [aiGroceryList, setAiGroceryList] = useState([])
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' })

  const { data: adaptiveData, isLoading: adaptiveLoading } = useGetAdaptiveRecommendationsQuery()
  const [generateMealPlan, { isLoading: isGenerating }] = useGenerateMealPlanMutation()

  const adaptiveRecs = adaptiveData?.data?.recommendations || []
  const recentAvg = adaptiveData?.data?.recentAvg || null
  const trend = adaptiveData?.data?.trend || null
  const patterns = adaptiveData?.data?.patterns || null

  const priorityColor = (priority) =>
    priority === 'high' ? 'text-red-500 bg-red-500/10' :
    priority === 'medium' ? 'text-orange-500 bg-orange-500/10' :
    'text-primary bg-primary/10'

  const handleAddMeal = (day, mealType) => {
    setShowAddMeal({ day, mealType })
    setMealForm({ name: '', calories: '', notes: '' })
  }

  const handleSaveMeal = () => {
    if (!mealForm.name.trim()) {
      alert('Please enter a meal name')
      return
    }

    const { day, mealType } = showAddMeal
    setMealPlans(prev => ({
      ...prev,
      [day]: {
        ...prev[day],
        [mealType]: {
          name: mealForm.name.trim(),
          calories: mealForm.calories ? Number(mealForm.calories) : 0,
          notes: mealForm.notes.trim()
        }
      }
    }))
    setShowAddMeal(null)
    setMealForm({ name: '', calories: '', notes: '' })
  }

  const handleDeleteMeal = (day, mealType) => {
    setMealPlans(prev => {
      const newPlans = { ...prev }
      if (newPlans[day]) {
        delete newPlans[day][mealType]
        if (Object.keys(newPlans[day]).length === 0) {
          delete newPlans[day]
        }
      }
      return newPlans
    })
  }

  const getDayTotalCalories = (day) => {
    if (!mealPlans[day]) return 0
    return Object.values(mealPlans[day]).reduce((sum, meal) => sum + (meal.calories || 0), 0)
  }

  const getWeekTotalCalories = () => {
    return DAYS_OF_WEEK.reduce((sum, day) => sum + getDayTotalCalories(day), 0)
  }

  const getMealIcon = (mealType) => {
    switch(mealType) {
      case 'Breakfast': return Coffee
      case 'Lunch': return Utensils
      case 'Dinner': return UtensilsCrossed
      case 'Snack': return Apple
      default: return Utensils
    }
  }

  const getMealIconColor = (mealType) => {
    switch(mealType) {
      case 'Breakfast': return 'text-amber-500'
      case 'Lunch': return 'text-blue-500'
      case 'Dinner': return 'text-purple-500'
      case 'Snack': return 'text-green-500'
      default: return 'text-muted-foreground'
    }
  }

  const handleGeneratePlan = async () => {
    try {
      const result = await generateMealPlan(generatorPrefs).unwrap()
      setGeneratedPlan(result.data)
      setShowGenerator(false)
    } catch (err) {
      console.error('Failed to generate meal plan:', err)
      alert('Failed to generate meal plan. Please try again.')
    }
  }

  const handleApplyGeneratedPlan = () => {
    if (!generatedPlan?.mealPlan) return
    
    const newPlans = {}
    Object.entries(generatedPlan.mealPlan).forEach(([day, meals]) => {
      newPlans[day] = {}
      Object.entries(meals).forEach(([mealType, meal]) => {
        const capitalizedType = mealType.charAt(0).toUpperCase() + mealType.slice(1)
        newPlans[day][capitalizedType] = {
          name: meal.name,
          calories: meal.calories || 0,
          notes: meal.description || '',
        }
      })
    })
    setMealPlans(newPlans)
    setGeneratedPlan(null)
  }

  const handleMergeGeneratedPlan = () => {
    if (!generatedPlan?.mealPlan) return

    setMealPlans(prev => {
      const merged = { ...prev }

      Object.entries(generatedPlan.mealPlan).forEach(([day, meals]) => {
        if (!merged[day]) merged[day] = {}

        Object.entries(meals).forEach(([mealType, meal]) => {
          const capitalizedType = mealType.charAt(0).toUpperCase() + mealType.slice(1)
          merged[day][capitalizedType] = {
            name: meal.name,
            calories: meal.calories || 0,
            notes: meal.description || '',
          }
        })
      })

      return merged
    })

    setGeneratedPlan(null)
  }

  const handleAddGeneratedMeal = (day, mealType, meal) => {
    const capitalizedType = mealType.charAt(0).toUpperCase() + mealType.slice(1)

    setMealPlans(prev => ({
      ...prev,
      [day]: {
        ...(prev[day] || {}),
        [capitalizedType]: {
          name: meal.name,
          calories: meal.calories || 0,
          notes: meal.description || '',
        },
      },
    }))

    setToast({
      show: true,
      message: `${meal.name} added to ${day} ${capitalizedType}`,
      type: 'success',
    })
  }

  const handleAddGeneratedGrocery = () => {
    if (!generatedPlan?.shoppingList?.length) return
    setAiGroceryList(generatedPlan.shoppingList)
    setGeneratedPlan(null)
    setActiveSection('grocery')
  }

  const toggleCuisine = (cuisine) => {
    setGeneratorPrefs(prev => ({
      ...prev,
      cuisinePreferences: prev.cuisinePreferences.includes(cuisine)
        ? prev.cuisinePreferences.filter(c => c !== cuisine)
        : [...prev.cuisinePreferences, cuisine]
    }))
  }

  const toggleAllergy = (allergy) => {
    setGeneratorPrefs(prev => ({
      ...prev,
      allergies: prev.allergies.includes(allergy)
        ? prev.allergies.filter(a => a !== allergy)
        : [...prev.allergies, allergy]
    }))
  }

  return (
    <UserLayout>
      <div>
        <Toast
          show={toast.show}
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(prev => ({ ...prev, show: false }))}
          duration={1800}
        />

        {/* Page Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Meal Plans & Recommendations</h1>
          <p className="text-sm text-muted-foreground">Plans, grocery lists, and personalized insights</p>
        </div>

        {/* Section Tabs */}
        <div className="flex gap-2 mb-6 p-1 bg-muted rounded-lg w-fit">
          {[
            { value: 'plans', label: 'Meal Plans', icon: Calendar },
            { value: 'grocery', label: 'Grocery List', icon: ShoppingCart },
            { value: 'recommendations', label: 'Smart Tips', icon: Lightbulb },
          ].map((s) => {
            const Icon = s.icon
            return (
              <button key={s.value} onClick={() => setActiveSection(s.value)}
                className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-all duration-150 ${
                  activeSection === s.value
                    ? 'bg-background text-foreground shadow-sm'
                    : 'text-muted-foreground hover:text-foreground'
                }`}
              >
                <Icon className="w-4 h-4" />
                {s.label}
              </button>
            )
          })}
        </div>

        {/* ──── MEAL PLANS SECTION ──── */}
        {activeSection === 'plans' && (
          <div className="space-y-6">
            {/* Weekly Summary */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-sm text-muted-foreground mb-1">Planned Meals</p>
                <p className="text-3xl font-bold text-foreground">
                  {Object.values(mealPlans).reduce((sum, day) => sum + Object.keys(day).length, 0)}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-sm text-muted-foreground mb-1">Days Planned</p>
                <p className="text-3xl font-bold text-foreground">
                  {Object.keys(mealPlans).length} / 7
                </p>
              </div>
              <div className="rounded-xl border border-border bg-card p-5">
                <p className="text-sm text-muted-foreground mb-1">Weekly Calories</p>
                <p className="text-3xl font-bold text-foreground">
                  {getWeekTotalCalories().toLocaleString()}
                </p>
              </div>
            </div>

            {/* Weekly Meal Plan Grid */}
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-lg font-semibold text-foreground">Weekly Meal Plan</h2>
                  <p className="text-sm text-muted-foreground">Plan your meals for the week ahead</p>
                </div>
                <button
                  onClick={() => setShowGenerator(true)}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-linear-to-r from-purple-500 to-blue-500 text-white font-medium text-sm hover:opacity-90 transition-opacity"
                >
                  <Sparkles className="w-4 h-4" />
                  AI Generate Plan
                </button>
              </div>

              <div className="space-y-6">
                {DAYS_OF_WEEK.map((day) => (
                  <div key={day} className="border-b border-border last:border-0 pb-6 last:pb-0">
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h3 className="font-semibold text-foreground">{day}</h3>
                        <p className="text-xs text-muted-foreground">
                          {getDayTotalCalories(day) > 0 ? `${getDayTotalCalories(day)} calories` : 'No meals planned'}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                      {MEAL_TYPES.map((mealType) => {
                        const meal = mealPlans[day]?.[mealType]
                        const MealIcon = getMealIcon(mealType)
                        const iconColor = getMealIconColor(mealType)
                        
                        return (
                          <div key={mealType} className="relative">
                            {meal ? (
                              <div className="p-4 rounded-lg border border-border bg-muted/30 hover:bg-muted/50 transition-colors">
                                <div className="flex items-start justify-between mb-2">
                                  <div className="flex items-center gap-2">
                                    <MealIcon className={`w-4 h-4 ${iconColor}`} />
                                    <p className="text-xs font-medium text-muted-foreground">{mealType}</p>
                                  </div>
                                  <button
                                    onClick={() => handleDeleteMeal(day, mealType)}
                                    className="p-1 rounded hover:bg-destructive/10 transition-colors text-muted-foreground hover:text-destructive"
                                  >
                                    <Trash2 className="w-3 h-3" />
                                  </button>
                                </div>
                                <h4 className="font-medium text-foreground text-sm mb-1">{meal.name}</h4>
                                {meal.calories > 0 && (
                                  <p className="text-xs text-muted-foreground">{meal.calories} cal</p>
                                )}
                                {meal.notes && (
                                  <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{meal.notes}</p>
                                )}
                              </div>
                            ) : (
                              <button
                                onClick={() => handleAddMeal(day, mealType)}
                                className="w-full h-full min-h-25 p-4 rounded-lg border border-dashed border-border hover:border-primary hover:bg-primary/5 transition-colors flex flex-col items-center justify-center gap-2 text-muted-foreground hover:text-primary"
                              >
                                <MealIcon className={`w-6 h-6 ${iconColor} opacity-50`} />
                                <p className="text-xs font-medium">{mealType}</p>
                                <Plus className="w-4 h-4" />
                              </button>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Quick Tips */}
            <div className="rounded-xl border border-blue-500/30 bg-blue-500/5 p-5">
              <div className="flex items-start gap-3">
                <Lightbulb className="w-5 h-5 text-blue-500 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-semibold text-foreground mb-1">Meal Planning Tips</h3>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    <li>• Plan meals in advance to save time and stick to your nutrition goals</li>
                    <li>• Use the Grocery List tab to see recommended items based on your nutrient gaps</li>
                    <li>• Check Smart Tips for personalized recommendations based on your eating patterns</li>
                    <li>• Click "AI Generate Plan" to create a personalized meal plan based on your preferences</li>
                  </ul>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* Add/Edit Meal Dialog */}
        {showAddMeal && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-in fade-in duration-200"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setShowAddMeal(null)
                setMealForm({ name: '', calories: '', notes: '' })
              }
            }}
          >
            <div className="bg-card rounded-xl border border-border max-w-md w-full p-6 animate-in zoom-in duration-200">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground">
                  Add {showAddMeal.mealType} - {showAddMeal.day}
                </h3>
                <button
                  onClick={() => {
                    setShowAddMeal(null)
                    setMealForm({ name: '', calories: '', notes: '' })
                  }}
                  className="p-1 rounded-lg hover:bg-accent transition-colors"
                >
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>

              <div className="space-y-4">
                {/* Meal Name */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Meal Name *
                  </label>
                  <input
                    type="text"
                    placeholder="e.g., Grilled Chicken Salad"
                    value={mealForm.name}
                    onChange={(e) => setMealForm({ ...mealForm, name: e.target.value })}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                    autoFocus
                  />
                </div>

                {/* Calories */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Calories (optional)
                  </label>
                  <input
                    type="number"
                    placeholder="e.g., 450"
                    value={mealForm.calories}
                    onChange={(e) => setMealForm({ ...mealForm, calories: e.target.value })}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                  />
                </div>

                {/* Notes */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Notes (optional)
                  </label>
                  <textarea
                    placeholder="Recipe, ingredients, or preparation notes..."
                    value={mealForm.notes}
                    onChange={(e) => setMealForm({ ...mealForm, notes: e.target.value })}
                    rows={3}
                    className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors resize-none"
                  />
                </div>

                {/* Buttons */}
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => {
                      setShowAddMeal(null)
                      setMealForm({ name: '', calories: '', notes: '' })
                    }}
                    className="flex-1 inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleSaveMeal}
                    className="flex-1 inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity"
                  >
                    Add Meal
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* AI Meal Plan Generator Modal */}
        {showGenerator && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-in fade-in duration-200"
            onClick={(e) => {
              if (e.target === e.currentTarget && !isGenerating) {
                setShowGenerator(false)
              }
            }}
          >
            <div className="bg-card rounded-xl border border-border max-w-2xl w-full max-h-[90vh] overflow-y-auto p-6 animate-in zoom-in duration-200">
              <div className="flex items-center justify-between mb-6">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-linear-to-r from-purple-500 to-blue-500">
                    <Sparkles className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-foreground">AI Meal Plan Generator</h3>
                    <p className="text-sm text-muted-foreground">Customize your preferences</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowGenerator(false)}
                  disabled={isGenerating}
                  className="p-1 rounded-lg hover:bg-accent transition-colors disabled:opacity-50"
                >
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>

              <div className="space-y-6">
                {/* Diet Type Selection */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-3 block">
                    Diet Type *
                  </label>
                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    {DIET_TYPES.map((diet) => {
                      const Icon = diet.icon
                      const isSelected = generatorPrefs.dietType === diet.value
                      return (
                        <button
                          key={diet.value}
                          onClick={() => setGeneratorPrefs(prev => ({ ...prev, dietType: diet.value }))}
                          className={`p-3 rounded-lg border text-left transition-all ${
                            isSelected
                              ? 'border-primary bg-primary/10 ring-2 ring-primary/20'
                              : 'border-border hover:border-primary/50 hover:bg-muted/50'
                          }`}
                        >
                          <div className="flex items-center gap-2 mb-1">
                            <Icon className={`w-4 h-4 ${isSelected ? 'text-primary' : 'text-muted-foreground'}`} />
                            <span className={`text-sm font-medium ${isSelected ? 'text-primary' : 'text-foreground'}`}>
                              {diet.label}
                            </span>
                          </div>
                          <p className="text-xs text-muted-foreground">{diet.description}</p>
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Meals per Day & Snacks */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">
                      Meals per Day
                    </label>
                    <select
                      value={generatorPrefs.mealsPerDay}
                      onChange={(e) => setGeneratorPrefs(prev => ({ ...prev, mealsPerDay: Number(e.target.value) }))}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                    >
                      <option value={2}>2 meals</option>
                      <option value={3}>3 meals</option>
                      <option value={4}>4 meals</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">
                      Include Snacks
                    </label>
                    <div className="flex items-center h-10">
                      <button
                        onClick={() => setGeneratorPrefs(prev => ({ ...prev, includeSnacks: !prev.includeSnacks }))}
                        className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                          generatorPrefs.includeSnacks ? 'bg-primary' : 'bg-muted'
                        }`}
                      >
                        <span
                          className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                            generatorPrefs.includeSnacks ? 'translate-x-6' : 'translate-x-1'
                          }`}
                        />
                      </button>
                      <span className="ml-2 text-sm text-muted-foreground">
                        {generatorPrefs.includeSnacks ? 'Yes' : 'No'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Cuisine Preferences */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Cuisine Preferences (optional)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {CUISINE_OPTIONS.map((cuisine) => {
                      const isSelected = generatorPrefs.cuisinePreferences.includes(cuisine)
                      return (
                        <button
                          key={cuisine}
                          onClick={() => toggleCuisine(cuisine)}
                          className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                            isSelected
                              ? 'bg-primary text-primary-foreground'
                              : 'bg-muted text-muted-foreground hover:bg-muted/80'
                          }`}
                        >
                          {cuisine}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Allergies */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Allergies / Avoid (optional)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ALLERGY_OPTIONS.map((allergy) => {
                      const isSelected = generatorPrefs.allergies.includes(allergy)
                      return (
                        <button
                          key={allergy}
                          onClick={() => toggleAllergy(allergy)}
                          className={`px-3 py-1.5 rounded-full text-sm transition-colors ${
                            isSelected
                              ? 'bg-red-500 text-white'
                              : 'bg-muted text-muted-foreground hover:bg-muted/80'
                          }`}
                        >
                          {isSelected && <X className="w-3 h-3 inline mr-1" />}
                          {allergy}
                        </button>
                      )
                    })}
                  </div>
                </div>

                {/* Budget & Cooking Time */}
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">
                      Budget Level
                    </label>
                    <select
                      value={generatorPrefs.budgetLevel}
                      onChange={(e) => setGeneratorPrefs(prev => ({ ...prev, budgetLevel: e.target.value }))}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                    >
                      <option value="low">Budget-friendly</option>
                      <option value="medium">Medium</option>
                      <option value="high">Premium ingredients</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-sm font-medium text-foreground mb-2 block">
                      Cooking Time
                    </label>
                    <select
                      value={generatorPrefs.cookingTime}
                      onChange={(e) => setGeneratorPrefs(prev => ({ ...prev, cookingTime: e.target.value }))}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                    >
                      <option value="quick">Quick (under 20 min)</option>
                      <option value="medium">Medium (20-40 min)</option>
                      <option value="elaborate">Elaborate (40+ min)</option>
                    </select>
                  </div>
                </div>

                {/* Days */}
                <div>
                  <label className="text-sm font-medium text-foreground mb-2 block">
                    Days to Plan
                  </label>
                  <div className="flex gap-2">
                    {[3, 5, 7].map((d) => (
                      <button
                        key={d}
                        onClick={() => setGeneratorPrefs(prev => ({ ...prev, days: d }))}
                        className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                          generatorPrefs.days === d
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground hover:bg-muted/80'
                        }`}
                      >
                        {d} days
                      </button>
                    ))}
                  </div>
                </div>

                {/* Generate Button */}
                <div className="flex gap-3 pt-4 border-t border-border">
                  <button
                    onClick={() => setShowGenerator(false)}
                    disabled={isGenerating}
                    className="flex-1 inline-flex h-11 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleGeneratePlan}
                    disabled={isGenerating}
                    className="flex-1 inline-flex h-11 items-center justify-center gap-2 rounded-md bg-linear-to-r from-purple-500 to-blue-500 px-4 py-2 text-sm font-medium text-white hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    {isGenerating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <Sparkles className="w-4 h-4" />
                        Generate Meal Plan
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ──── GROCERY SUGGESTIONS SECTION ──── */}
        {activeSection === 'grocery' && (
          <div className="space-y-6">
            {aiGroceryList.length === 0 ? (
              <div className="text-center py-12">
                <ShoppingCart className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-50" />
                <p className="text-muted-foreground text-sm">No AI grocery list added yet.</p>
                <p className="text-xs text-muted-foreground mt-2">Generate a meal plan, then click "Add Grocery List" in the AI plan popover.</p>
              </div>
            ) : (
              <div className="rounded-xl border border-border bg-card p-6">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="text-lg font-semibold text-foreground flex items-center gap-2">
                    <ShoppingCart className="w-5 h-5 text-primary" /> AI Grocery List
                  </h2>
                  <button
                    onClick={() => setAiGroceryList([])}
                    className="px-3 py-1.5 rounded-lg border border-border text-sm font-medium text-muted-foreground hover:bg-muted transition-colors"
                  >
                    Clear List
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                  {aiGroceryList.map((category, i) => (
                    <div key={i} className="p-3 rounded-lg bg-muted/40 border border-border">
                      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide mb-2">{category.category}</p>
                      <ul className="text-sm text-foreground space-y-1">
                        {category.items.map((item, j) => (
                          <li key={j} className="flex items-center gap-2">
                            <span className="w-1.5 h-1.5 rounded-full bg-primary shrink-0" />
                            <span>{item}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* ──── ADAPTIVE RECOMMENDATIONS SECTION ──── */}
        {activeSection === 'recommendations' && (
          <div className="space-y-6">
            {adaptiveLoading ? (
              <div className="text-center py-12 text-muted-foreground"><p>Analyzing your eating patterns...</p></div>
            ) : (
              <>
                {/* Weekly Averages Card */}
                {recentAvg && (
                  <div className="rounded-xl border border-border bg-card p-6">
                    <h2 className="text-lg font-semibold text-foreground mb-4">Your Weekly Averages</h2>
                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                      {[
                        { label: 'Calories', value: `${recentAvg.calories}`, unit: 'cal' },
                        { label: 'Protein', value: `${recentAvg.protein}`, unit: 'g' },
                        { label: 'Carbs', value: `${recentAvg.carbs}`, unit: 'g' },
                        { label: 'Fat', value: `${recentAvg.fat}`, unit: 'g' },
                        { label: 'Meals/Day', value: `${recentAvg.mealsPerDay}`, unit: '' },
                      ].map((stat) => (
                        <div key={stat.label} className="text-center p-3 rounded-lg bg-muted/50">
                          <p className="text-xs text-muted-foreground mb-1">{stat.label}</p>
                          <p className="text-xl font-bold text-foreground">{stat.value}<span className="text-xs text-muted-foreground ml-1">{stat.unit}</span></p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Week-over-Week Trend */}
                {trend && (
                  <div className="rounded-xl border border-border bg-card p-6">
                    <h2 className="text-lg font-semibold text-foreground mb-4">Week-over-Week Trend</h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      {[
                        { label: 'Calories', value: trend.calories, unit: 'cal' },
                        { label: 'Protein', value: trend.protein, unit: 'g' },
                        { label: 'Carbs', value: trend.carbs, unit: 'g' },
                        { label: 'Fat', value: trend.fat, unit: 'g' },
                      ].map((t) => (
                        <div key={t.label} className="flex items-center gap-3 p-3 rounded-lg bg-muted/50">
                          {t.value > 0 ? <TrendingUp className="w-4 h-4 text-red-500" /> : <TrendingDown className="w-4 h-4 text-green-500" />}
                          <div>
                            <p className="text-xs text-muted-foreground">{t.label}</p>
                            <p className={`text-sm font-semibold ${t.value > 0 ? 'text-red-500' : 'text-green-500'}`}>
                              {t.value > 0 ? '+' : ''}{t.value}{t.unit}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Eating Pattern Insights */}
                {patterns && (
                  <div className="rounded-xl border border-border bg-card p-6">
                    <h2 className="text-lg font-semibold text-foreground mb-4">Eating Patterns</h2>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="p-3 rounded-lg bg-muted/50 text-center">
                        <p className="text-xs text-muted-foreground mb-1">Days Logged</p>
                        <p className="text-xl font-bold text-foreground">{patterns.daysLogged}<span className="text-xs text-muted-foreground">/7</span></p>
                      </div>
                      <div className="p-3 rounded-lg bg-muted/50 text-center">
                        <p className="text-xs text-muted-foreground mb-1">Breakfast Rate</p>
                        <p className="text-xl font-bold text-foreground">{patterns.breakfastRate}%</p>
                      </div>
                      {Object.entries(patterns.mealTypeCount || {}).filter(([k]) => k !== 'breakfast').map(([type, count]) => (
                        <div key={type} className="p-3 rounded-lg bg-muted/50 text-center">
                          <p className="text-xs text-muted-foreground mb-1 capitalize">{type}</p>
                          <p className="text-xl font-bold text-foreground">{count}<span className="text-xs text-muted-foreground ml-1">meals</span></p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Personalized Recommendations */}
                <div className="rounded-xl border border-border bg-card p-6">
                  <h2 className="text-lg font-semibold text-foreground mb-4 flex items-center gap-2">
                    <Lightbulb className="w-5 h-5 text-primary" /> Personalized Recommendations
                  </h2>
                  {adaptiveRecs.length === 0 ? (
                    <p className="text-sm text-muted-foreground">Log meals for a few days to receive personalized recommendations.</p>
                  ) : (
                    <div className="space-y-3">
                      {adaptiveRecs.map((rec, i) => (
                        <div key={i} className="flex items-start gap-3 p-4 rounded-lg bg-muted/50 border border-border">
                          <span className={`mt-0.5 px-2 py-0.5 rounded-full text-xs font-medium ${priorityColor(rec.priority)}`}>
                            {rec.priority}
                          </span>
                          <div>
                            <p className="text-sm font-medium text-foreground">{rec.title}</p>
                            <p className="text-sm text-muted-foreground mt-1">{rec.message}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* AI Generated Plan Popover */}
        {generatedPlan && (
          <div
            className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-in fade-in duration-200"
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setGeneratedPlan(null)
              }
            }}
          >
            <div className="bg-card rounded-xl border border-border max-w-6xl w-full max-h-[92vh] overflow-y-auto p-6 animate-in zoom-in duration-200">
              <div className="flex items-center justify-between gap-4 mb-4">
                <div className="flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-purple-500" />
                  <h2 className="text-lg font-semibold text-foreground">AI Generated Meal Plan</h2>
                </div>
                <button
                  onClick={() => setGeneratedPlan(null)}
                  className="px-3 py-1.5 rounded-lg border border-border text-sm font-medium text-muted-foreground hover:bg-muted transition-colors"
                >
                  Dismiss
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2 mb-4">
                <button
                  onClick={handleMergeGeneratedPlan}
                  className="px-4 py-1.5 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  Add All to Plan
                </button>
                <button
                  onClick={handleApplyGeneratedPlan}
                  className="px-4 py-1.5 rounded-lg bg-linear-to-r from-emerald-600 to-green-500 text-white text-sm font-medium hover:opacity-90 transition-opacity"
                >
                  Replace Current Plan
                </button>
                {generatedPlan.shoppingList?.length > 0 && (
                  <button
                    onClick={handleAddGeneratedGrocery}
                    className="px-4 py-1.5 rounded-lg border border-border text-sm font-medium text-foreground hover:bg-muted transition-colors"
                  >
                    Add Grocery List
                  </button>
                )}
              </div>

              {generatedPlan.dietCompliance && (
                <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20 mb-4">
                  <p className="text-sm text-green-700 dark:text-green-400">✓ {generatedPlan.dietCompliance}</p>
                </div>
              )}

              {generatedPlan.weeklyTotals && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
                  <div className="text-center p-2 rounded-lg bg-background border border-border">
                    <p className="text-xs text-muted-foreground">Avg Calories</p>
                    <p className="text-lg font-bold text-foreground">{generatedPlan.weeklyTotals.avgCalories}</p>
                  </div>
                  <div className="text-center p-2 rounded-lg bg-background border border-border">
                    <p className="text-xs text-muted-foreground">Avg Protein</p>
                    <p className="text-lg font-bold text-foreground">{generatedPlan.weeklyTotals.avgProtein}g</p>
                  </div>
                  <div className="text-center p-2 rounded-lg bg-background border border-border">
                    <p className="text-xs text-muted-foreground">Avg Carbs</p>
                    <p className="text-lg font-bold text-foreground">{generatedPlan.weeklyTotals.avgCarbs}g</p>
                  </div>
                  <div className="text-center p-2 rounded-lg bg-background border border-border">
                    <p className="text-xs text-muted-foreground">Avg Fat</p>
                    <p className="text-lg font-bold text-foreground">{generatedPlan.weeklyTotals.avgFat}g</p>
                  </div>
                </div>
              )}

              <div className="space-y-3 max-h-[52vh] overflow-y-auto pr-1">
                {generatedPlan.mealPlan && Object.entries(generatedPlan.mealPlan).map(([day, meals]) => (
                  <div key={day} className="p-3 rounded-lg bg-background border border-border">
                    <h4 className="font-semibold text-foreground mb-2">{day}</h4>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
                      {Object.entries(meals).map(([mealType, meal]) => (
                        <div key={mealType} className="p-2 rounded bg-muted/50 text-xs">
                          <p className="font-medium text-muted-foreground capitalize mb-1">{mealType}</p>
                          <p className="text-foreground font-medium mb-1">{meal.name}</p>
                          <p className="text-muted-foreground mb-2">{meal.calories} cal</p>
                          <button
                            onClick={() => handleAddGeneratedMeal(day, mealType, meal)}
                            className="w-full inline-flex items-center justify-center h-7 rounded-md bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity"
                          >
                            Add to Plan
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {generatedPlan.tips && generatedPlan.tips.length > 0 && (
                <div className="mt-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                  <p className="text-xs font-medium text-foreground mb-2">Meal Prep Tips</p>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    {generatedPlan.tips.map((tip, i) => (
                      <li key={i}>• {tip}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </UserLayout>
  )
}
