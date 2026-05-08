import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDispatch } from 'react-redux'
import { ChevronRight, ChevronLeft } from 'lucide-react'
import { useUpdateMeMutation } from '../services/authApi'
import { updateUser } from '../store/authSlice'

const GOAL_MAP = { lose: 'weight_loss', maintain: 'maintenance', gain: 'weight_gain' }
const ACTIVITY_MAP = { sedentary: 'sedentary', light: 'lightly_active', moderate: 'moderately_active', active: 'very_active' }

export default function OnboardingPage() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const [updateMe, { isLoading }] = useUpdateMeMutation()
  const [step, setStep] = useState(1)
  const [form, setForm] = useState({
    age: '',
    gender: '',
    height: '',
    weight: '',
    goal: '',
    activityLevel: '',
  })

  const handleChange = (e) =>
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }))

  const handleNext = () => {
    if (step < 3) setStep(step + 1)
    else handleSubmit()
  }

  const handleBack = () => {
    if (step > 1) setStep(step - 1)
  }

  const handleSkip = () => {
    navigate('/dashboard', { replace: true })
  }

  const handleSubmit = async () => {
    try {
      const payload = {
        age: Number(form.age),
        gender: form.gender,
        height: Number(form.height),
        weight: Number(form.weight),
        goal: GOAL_MAP[form.goal] || form.goal,
        activityLevel: ACTIVITY_MAP[form.activityLevel] || form.activityLevel,
      }
      const res = await updateMe(payload).unwrap()
      dispatch(updateUser(res.data.user))
      navigate('/dashboard', { replace: true })
    } catch {
      navigate('/dashboard', { replace: true })
    }
  }

  const isStepValid = () => {
    if (step === 1) return form.age && form.gender
    if (step === 2) return form.height && form.weight
    if (step === 3) return form.goal && form.activityLevel
    return false
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-background px-4">
      <div className="w-full max-w-lg">
        {/* Progress indicator */}
        <div className="mb-8">
          <div className="flex justify-between mb-2">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={`h-1.5 flex-1 mx-1 rounded-full transition-colors duration-300 ${
                  s <= step ? 'bg-primary' : 'bg-muted'
                }`}
              />
            ))}
          </div>
          <p className="text-sm text-muted-foreground text-center">
            Step {step} of 3
          </p>
        </div>

        {/* Card */}
        <div className="rounded-xl border border-border bg-card shadow-sm animate-in fade-in slide-in-from-bottom-4 duration-500">
          {/* Card Header */}
          <div className="flex flex-col space-y-1 p-6 pb-4">
            <h1 className="text-2xl font-bold tracking-tight text-card-foreground">
              {step === 1 && 'Personal Information'}
              {step === 2 && 'Body Metrics'}
              {step === 3 && 'Your Goals'}
            </h1>
            <p className="text-sm text-muted-foreground">
              {step === 1 && 'Tell us a bit about yourself'}
              {step === 2 && 'Help us calculate your needs'}
              {step === 3 && 'What do you want to achieve?'}
            </p>
          </div>

          {/* Card Content */}
          <div className="p-6 pt-0">
            {/* Step 1: Age & Gender */}
            {step === 1 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="age" className="text-sm font-medium text-foreground">
                    Age
                  </label>
                  <input
                    id="age"
                    name="age"
                    type="number"
                    value={form.age}
                    onChange={handleChange}
                    placeholder="25"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Gender</label>
                  <div className="grid grid-cols-3 gap-2">
                    {['male', 'female', 'other'].map((g) => (
                      <button
                        key={g}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, gender: g }))}
                        className={`py-2.5 rounded-md text-sm font-medium transition-all duration-150 border ${
                          form.gender === g
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-background text-foreground border-input hover:border-primary/50'
                        }`}
                      >
                        {g.charAt(0).toUpperCase() + g.slice(1)}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Step 2: Height & Weight */}
            {step === 2 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label htmlFor="height" className="text-sm font-medium text-foreground">
                    Height (cm)
                  </label>
                  <input
                    id="height"
                    name="height"
                    type="number"
                    value={form.height}
                    onChange={handleChange}
                    placeholder="170"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                  />
                </div>

                <div className="space-y-2">
                  <label htmlFor="weight" className="text-sm font-medium text-foreground">
                    Weight (kg)
                  </label>
                  <input
                    id="weight"
                    name="weight"
                    type="number"
                    value={form.weight}
                    onChange={handleChange}
                    placeholder="70"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                  />
                </div>
              </div>
            )}

            {/* Step 3: Goal & Activity */}
            {step === 3 && (
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Your Goal</label>
                  <div className="grid grid-cols-1 gap-2">
                    {[
                      { value: 'lose', label: 'Lose Weight' },
                      { value: 'maintain', label: 'Maintain Weight' },
                      { value: 'gain', label: 'Gain Weight' },
                    ].map((g) => (
                      <button
                        key={g.value}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, goal: g.value }))}
                        className={`py-2.5 rounded-md text-sm font-medium transition-all duration-150 border ${
                          form.goal === g.value
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-background text-foreground border-input hover:border-primary/50'
                        }`}
                      >
                        {g.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Activity Level</label>
                  <div className="grid grid-cols-1 gap-2">
                    {[
                      { value: 'sedentary', label: 'Sedentary (little or no exercise)' },
                      { value: 'light', label: 'Lightly Active (1-3 days/week)' },
                      { value: 'moderate', label: 'Moderately Active (3-5 days/week)' },
                      { value: 'active', label: 'Very Active (6-7 days/week)' },
                    ].map((a) => (
                      <button
                        key={a.value}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, activityLevel: a.value }))}
                        className={`py-2.5 px-3 rounded-md text-sm font-medium transition-all duration-150 border text-left ${
                          form.activityLevel === a.value
                            ? 'bg-primary text-primary-foreground border-primary'
                            : 'bg-background text-foreground border-input hover:border-primary/50'
                        }`}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Buttons */}
            <div className="flex gap-3 mt-6">
              {step > 1 && (
                <button
                  type="button"
                  onClick={handleBack}
                  className="inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors"
                >
                  <ChevronLeft className="w-4 h-4 mr-1" />
                  Back
                </button>
              )}
              <button
                type="button"
                onClick={handleNext}
                disabled={!isStepValid()}
                className="inline-flex flex-1 h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {step === 3 ? (isLoading ? 'Saving...' : 'Complete') : 'Next'}
                {step < 3 && <ChevronRight className="w-4 h-4 ml-1" />}
              </button>
            </div>

            <button
              type="button"
              onClick={handleSkip}
              className="w-full mt-3 text-sm text-muted-foreground hover:text-foreground transition-colors"
            >
              Skip for now
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
