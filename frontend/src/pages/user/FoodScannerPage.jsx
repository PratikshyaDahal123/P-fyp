import { useState } from 'react'
import { useSelector } from 'react-redux'
import { Camera, Upload, X, Check, Brain, Crown, Lock } from 'lucide-react'
import UserLayout from '../../components/UserLayout'
import UpgradePopover from '../../components/UpgradePopover'
import Toast from '../../components/Toast'
import { usePredictFoodMutation } from '../../services/foodRecognitionApi'
import { useAddMealMutation } from '../../services/foodLogApi'
import { selectUser } from '../../store/authSlice'
import {
  useGetMySubscriptionQuery,
  useGetMyDemoRequestQuery,
  useRequestDemoMutation,
} from '../../services/subscriptionApi'

export default function FoodScannerPage() {
  const [image, setImage] = useState(null)
  const [results, setResults] = useState(null)
  const [mlPrediction, setMlPrediction] = useState(null)
  const [addedItems, setAddedItems] = useState({})
  const [toast, setToast] = useState({ show: false, message: '', type: 'success' })
  const [showUpgrade, setShowUpgrade] = useState(false)
  const user = useSelector(selectUser)
  const [predictFood, { isLoading: isScanning }] = usePredictFoodMutation()
  const [addMeal] = useAddMealMutation()
  const [requestDemo, { isLoading: isRequestingDemo }] = useRequestDemoMutation()
  const { data: subscriptionData, isFetching: isFetchingSubscription } = useGetMySubscriptionQuery(user?._id, {
    refetchOnMountOrArgChange: true,
  })

  const subscription = subscriptionData?.data
  const hasFoodScan = !isFetchingSubscription && subscription?.status === 'active' && subscription?.features?.foodScan

  const { data: demoRequestData } = useGetMyDemoRequestQuery(undefined, {
    skip: hasFoodScan,
  })

  const demoRequest = demoRequestData?.data
  const isDemoPending = demoRequest?.status === 'pending'
  const isDemoApproved = demoRequest?.status === 'approved'
  const isDemoRejected = demoRequest?.status === 'rejected'

  const handleAddToLog = async (food, index) => {
    try {
      const today = new Date().toISOString().split('T')[0]
      await addMeal({
        date: today,
        mealType: 'snack',
        foods: [{
          name: food.name,
          calories: Math.round(food.calories),
          protein: Math.round(food.protein || 0),
          carbs: Math.round(food.carbs || 0),
          fat: Math.round(food.fats || food.fat || 0),
          fiber: Math.round(food.fiber || 0),
          sugar: Math.round(food.sugar || 0),
        }],
      }).unwrap()
      setAddedItems(prev => ({ ...prev, [index]: true }))
    } catch (err) {
      console.error('Failed to add to log:', err)
      setToast({ show: true, message: 'Failed to add to food log. Please try again.', type: 'error' })
    }
  }

  const handleImageUpload = async (e) => {
    if (!hasFoodScan) {
      setShowUpgrade(true)
      setToast({ show: true, message: 'Premium is required to use AI Food Scanner.', type: 'warning' })
      return
    }

    const file = e.target.files?.[0]
    if (file) {
      const reader = new FileReader()
      reader.onloadend = () => {
        setImage(reader.result)
      }
      reader.readAsDataURL(file)

      try {
        const formData = new FormData()
        formData.append('image', file)

        const response = await predictFood(formData).unwrap()

        if (response.mlPrediction) {
          setMlPrediction(response.mlPrediction)
        }

        if (response.success && response.foods && response.foods.length > 0) {
          setResults(response.foods)
        } else {
          setResults([])
        }
      } catch (error) {
        console.error('Failed to recognize food:', error)
        if (error?.data?.requiresUpgrade) {
          setShowUpgrade(true)
          setImage(null)
        } else {
          setToast({ show: true, message: 'Failed to recognize food. Please try again.', type: 'error' })
        }
        setResults([])
      }
    }
  }

  const handleRequestDemo = async () => {
    try {
      await requestDemo({
        message: 'Requesting premium demo access for product trial.',
      }).unwrap()
      setToast({ show: true, message: 'Demo request sent to admin successfully.', type: 'success' })
    } catch (err) {
      setToast({
        show: true,
        message: err?.data?.message || 'Failed to submit demo request. Please try again.',
        type: 'error',
      })
    }
  }

  const handleReset = () => {
    setImage(null)
    setResults(null)
    setMlPrediction(null)
    setAddedItems({})
  }

  const getTotalNutrition = () => {
    if (!results || results.length === 0) return null
    return results.reduce((total, food) => ({
      calories: total.calories + (food.calories || 0),
      protein: total.protein + (food.protein || 0),
      carbs: total.carbs + (food.carbs || 0),
      fats: total.fats + (food.fats || food.fat || 0)
    }), { calories: 0, protein: 0, carbs: 0, fats: 0 })
  }

  return (
    <UserLayout>
      <div>
        <Toast
          show={toast.show}
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(prev => ({ ...prev, show: false }))}
        />

        <UpgradePopover
          isOpen={showUpgrade}
          onClose={() => setShowUpgrade(false)}
          feature="foodScan"
          currentPlan={subscription?.plan || 'basic'}
          requiredPlan="premium"
        />

        <div className="mb-6 flex items-center justify-between">
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-foreground">AI Food Scanner</h1>
              {!hasFoodScan && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/30 text-amber-700 dark:text-amber-400 text-xs font-medium">
                  <Crown className="w-3 h-3" />
                  Premium
                </span>
              )}
              {!hasFoodScan && isDemoPending && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-xs font-medium">
                  Demo Pending
                </span>
              )}
            </div>
            <p className="text-sm text-muted-foreground">Instant nutrition recognition</p>
          </div>
          {!hasFoodScan && (
            <button
              onClick={() => setShowUpgrade(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-linear-to-r from-amber-500 to-orange-500 text-white text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <Crown className="w-4 h-4" />
              Upgrade to Use
            </button>
          )}
        </div>

        {!image ? (
          <div className="max-w-2xl mx-auto">
            <div className={`rounded-xl border-2 border-dashed bg-card p-12 text-center ${!hasFoodScan ? 'border-amber-300 dark:border-amber-700' : 'border-border'}`}>
              <div className={`w-20 h-20 mx-auto mb-6 rounded-full flex items-center justify-center ${!hasFoodScan ? 'bg-amber-100 dark:bg-amber-900/30' : 'bg-primary/10'}`}>
                {!hasFoodScan ? (
                  <Lock className="w-10 h-10 text-amber-600 dark:text-amber-400" />
                ) : (
                  <Camera className="w-10 h-10 text-primary" />
                )}
              </div>
              <h2 className="text-xl font-semibold text-foreground mb-2">
                {!hasFoodScan ? 'Premium Feature' : 'Scan Your Food'}
              </h2>
              <p className="text-sm text-muted-foreground mb-4">
                {!hasFoodScan
                  ? 'Upgrade to Premium to use AI food scanning and get instant nutrition information'
                  : 'Take a photo or upload an image to identify food and get nutrition information'
                }
              </p>
              {!hasFoodScan && (isDemoPending || isDemoRejected) && (
                <p className="text-xs text-muted-foreground mb-6">
                  {isDemoPending
                    ? 'Your demo request is pending admin approval.'
                    : `Your last demo request was rejected${demoRequest?.rejectionReason ? `: ${demoRequest.rejectionReason}` : '.'}`}
                </p>
              )}

              {!hasFoodScan ? (
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <button
                    onClick={() => setShowUpgrade(true)}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-linear-to-r from-amber-500 to-orange-500 text-white font-medium hover:opacity-90 transition-opacity"
                  >
                    <Crown className="w-5 h-5" />
                    Upgrade to Premium
                  </button>

                  <button
                    onClick={handleRequestDemo}
                    disabled={isRequestingDemo || isDemoPending || isDemoApproved}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-md border border-input bg-background text-foreground font-medium hover:bg-accent hover:text-accent-foreground transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
                  >
                    {isDemoPending
                      ? 'Demo Requested'
                      : isDemoApproved
                        ? 'Demo Approved'
                        : isRequestingDemo
                          ? 'Requesting...'
                          : 'Request 7-Day Demo'}
                  </button>
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <label className="inline-flex items-center gap-2 px-6 py-3 rounded-md bg-primary text-primary-foreground font-medium hover:opacity-90 transition-opacity cursor-pointer">
                    <Camera className="w-5 h-5" />
                    Take Photo
                    <input
                      type="file"
                      accept="image/*"
                      capture="environment"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>

                  <label className="inline-flex items-center gap-2 px-6 py-3 rounded-md border border-input bg-background text-foreground font-medium hover:bg-accent hover:text-accent-foreground transition-colors cursor-pointer">
                    <Upload className="w-5 h-5" />
                    Upload Image
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleImageUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-foreground">Image</h2>
                <button
                  onClick={handleReset}
                  className="p-2 rounded-lg hover:bg-muted transition-colors"
                >
                  <X className="w-5 h-5 text-muted-foreground" />
                </button>
              </div>
              <img
                src={image}
                alt="Food"
                className="w-full rounded-lg object-cover"
              />
            </div>

            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4">
                {isScanning ? 'Analyzing...' : 'Detected Foods'}
              </h2>

              {isScanning ? (
                <div className="flex flex-col items-center justify-center py-12">
                  <div className="w-16 h-16 border-4 border-primary/30 border-t-primary rounded-full animate-spin mb-4" />
                  <p className="text-sm text-muted-foreground">Scanning your food...</p>
                </div>
              ) : results !== null ? (
                <div className="space-y-4">

                  {mlPrediction && (
                    <div className="p-4 rounded-lg bg-primary/5 border border-primary/20">
                      <div className="flex items-center gap-2 mb-3">
                        <Brain className="w-4 h-4 text-primary" />
                        <span className="text-xs font-semibold text-primary uppercase tracking-wide">ML Model Prediction</span>
                      </div>
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-semibold text-foreground text-base">{mlPrediction.prediction}</span>
                        <span className="text-xs px-2 py-1 rounded-full bg-primary text-primary-foreground font-medium">
                          {mlPrediction.confidence.toFixed(1)}% confident
                        </span>
                      </div>
                      <div className="space-y-1.5">
                        {mlPrediction.top5.map((item, i) => (
                          <div key={i} className="flex items-center gap-2">
                            <span className="text-xs text-muted-foreground w-28 truncate">{item.class}</span>
                            <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                              <div
                                className="h-full bg-primary rounded-full transition-all"
                                style={{ width: `${item.confidence}%` }}
                              />
                            </div>
                            <span className="text-xs text-muted-foreground w-10 text-right">{item.confidence.toFixed(1)}%</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {results && results.length > 0 ? (
                    <>
                      {results.map((food, i) => (
                        <div key={i} className="p-4 rounded-lg bg-muted/50 border border-border">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <p className="font-medium text-foreground">{food.name}</p>
                              <p className="text-xs text-muted-foreground">{food.serving}</p>
                              <p className="text-xs text-muted-foreground/60 mt-0.5">Source: USDA Nutrient Database</p>
                            </div>
                            {food.confidence && (
                              <span className="text-xs px-2 py-1 rounded-full bg-primary/10 text-primary font-medium">
                                {Math.round(food.confidence)}% confidence
                              </span>
                            )}
                          </div>

                          <div className="grid grid-cols-2 gap-2 mb-3">
                            <div>
                              <p className="text-xs text-muted-foreground">Calories</p>
                              <p className="text-sm font-semibold text-foreground">{Math.round(food.calories)} kcal</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Protein</p>
                              <p className="text-sm font-semibold text-foreground">{Math.round(food.protein)}g</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Carbs</p>
                              <p className="text-sm font-semibold text-foreground">{Math.round(food.carbs)}g</p>
                            </div>
                            <div>
                              <p className="text-xs text-muted-foreground">Fats</p>
                              <p className="text-sm font-semibold text-foreground">{Math.round(food.fats)}g</p>
                            </div>
                            {food.fiber > 0 && (
                              <div>
                                <p className="text-xs text-muted-foreground">Fiber</p>
                                <p className="text-sm font-semibold text-foreground">{Math.round(food.fiber)}g</p>
                              </div>
                            )}
                            {food.sugar > 0 && (
                              <div>
                                <p className="text-xs text-muted-foreground">Sugar</p>
                                <p className="text-sm font-semibold text-foreground">{Math.round(food.sugar)}g</p>
                              </div>
                            )}
                          </div>

                          <button
                            onClick={() => handleAddToLog(food, i)}
                            disabled={addedItems[i]}
                            className="w-full inline-flex items-center justify-center gap-2 h-9 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-60 disabled:cursor-not-allowed"
                          >
                            <Check className="w-4 h-4" />
                            {addedItems[i] ? 'Added!' : 'Add to Log'}
                          </button>
                        </div>
                      ))}

                      {getTotalNutrition() && (
                        <div className="pt-4 border-t border-border">
                          <div className="flex justify-between mb-2">
                            <span className="font-medium text-foreground">Total Calories</span>
                            <span className="font-semibold text-primary">
                              {Math.round(getTotalNutrition().calories)} kcal
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-2 text-xs">
                            <div className="text-center">
                              <p className="text-muted-foreground">Protein</p>
                              <p className="font-semibold text-foreground">{Math.round(getTotalNutrition().protein)}g</p>
                            </div>
                            <div className="text-center">
                              <p className="text-muted-foreground">Carbs</p>
                              <p className="font-semibold text-foreground">{Math.round(getTotalNutrition().carbs)}g</p>
                            </div>
                            <div className="text-center">
                              <p className="text-muted-foreground">Fats</p>
                              <p className="font-semibold text-foreground">{Math.round(getTotalNutrition().fats)}g</p>
                            </div>
                          </div>
                        </div>
                      )}
                    </>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-8">
                      <Camera className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
                      <p className="text-sm text-muted-foreground mb-4">No food details detected.</p>
                    </div>
                  )}

                  <button
                    onClick={handleReset}
                    className="w-full inline-flex items-center justify-center h-10 rounded-md border border-input bg-background text-foreground font-medium hover:bg-accent hover:text-accent-foreground transition-colors"
                  >
                    Scan Another
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-12">
                  <Camera className="w-12 h-12 text-muted-foreground mb-4 opacity-50" />
                  <p className="text-sm text-muted-foreground mb-4">No food detected in this image.</p>
                  <button
                    onClick={handleReset}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
                  >
                    Try Another Image
                  </button>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </UserLayout>
  )
}
