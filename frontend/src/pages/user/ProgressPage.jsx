import { useState } from 'react'
import { TrendingDown, TrendingUp, Camera, Plus, X, Calculator } from 'lucide-react'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import UserLayout from '../../components/UserLayout'
import ConfirmationModal from '../../components/ConfirmationModal'
import { useGetProgressLogsQuery, useAddProgressLogMutation } from '../../services/progressApi'

export default function ProgressPage() {
  const [view, setView] = useState('weight') // weight, measurements, photos
  const [showWeightModal, setShowWeightModal] = useState(false)
  const [showBmiModal, setShowBmiModal] = useState(false)
  const [showMeasurementsModal, setShowMeasurementsModal] = useState(false)
  const [showPhotoModal, setShowPhotoModal] = useState(false)
  const [weightForm, setWeightForm] = useState({ weight: '', date: new Date().toISOString().split('T')[0] })
  const [bmiForm, setBmiForm] = useState({
    weight: '',
    height: '',
    date: new Date().toISOString().split('T')[0],
  })
  const [measurementsForm, setMeasurementsForm] = useState({ 
    waist: '', 
    chest: '', 
    hips: '', 
    date: new Date().toISOString().split('T')[0] 
  })
  const [modal, setModal] = useState({ isOpen: false, type: 'info', title: '', message: '', onConfirm: null })

  const { data: progressData, refetch } = useGetProgressLogsQuery({})
  const [addProgressLog, { isLoading: isAdding }] = useAddProgressLogMutation()

  const weightData = progressData?.data?.map(log => ({
    date: log.date,
    weight: log.weight
  })) || []

  const numericWeights = weightData
    .map(item => Number(item.weight))
    .filter(weight => !Number.isNaN(weight))
  const minWeightValue = numericWeights.length ? Math.min(...numericWeights) : 0
  const maxWeightValue = numericWeights.length ? Math.max(...numericWeights) : 100
  const weightRange = maxWeightValue - minWeightValue
  const yAxisPadding = weightRange > 0 ? Math.max(1, Math.ceil(weightRange * 0.2)) : 2
  const yAxisMin = Math.max(0, minWeightValue - yAxisPadding)
  const yAxisMax = maxWeightValue + yAxisPadding

  const currentWeight = weightData.length > 0 ? Number(weightData[weightData.length - 1].weight) : 0
  const currentBmi = progressData?.data?.length ? Number(progressData.data[progressData.data.length - 1]?.bmi || 0) : 0
  const startWeight = weightData.length > 0 ? Number(weightData[0].weight) : 0
  const goalWeight = 75
  const weightDelta = currentWeight - startWeight
  const totalDistanceToGoal = Math.abs(goalWeight - startWeight)
  const currentDistanceToGoal = Math.abs(goalWeight - currentWeight)
  const progressRaw = totalDistanceToGoal > 0
    ? ((totalDistanceToGoal - currentDistanceToGoal) / totalDistanceToGoal) * 100
    : currentWeight === goalWeight ? 100 : 0
  const progress = Math.max(0, Math.min(100, progressRaw))

  const bmiValue = (() => {
    const weight = Number(bmiForm.weight)
    const heightCm = Number(bmiForm.height)
    if (weight <= 0 || heightCm <= 0) return null
    const value = weight / ((heightCm / 100) ** 2)
    return Number(value.toFixed(1))
  })()

  const bmiCategory = (() => {
    if (!bmiValue) return null
    if (bmiValue < 18.5) return 'Underweight'
    if (bmiValue < 25) return 'Normal'
    if (bmiValue < 30) return 'Overweight'
    return 'Obese'
  })()

  // Modal helpers
  const showSuccessModal = (message) => {
    setModal({
      isOpen: true,
      type: 'success',
      title: 'Success',
      message,
      confirmText: 'OK',
      onConfirm: () => setModal(prev => ({ ...prev, isOpen: false }))
    })
  }

  const showErrorModal = (message) => {
    setModal({
      isOpen: true,
      type: 'danger',
      title: 'Error',
      message,
      confirmText: 'OK',
      onConfirm: () => setModal(prev => ({ ...prev, isOpen: false }))
    })
  }

  const showInfoModal = (message) => {
    setModal({
      isOpen: true,
      type: 'info',
      title: 'Information',
      message,
      confirmText: 'OK',
      onConfirm: () => setModal(prev => ({ ...prev, isOpen: false }))
    })
  }

  // Handle weight log submission
  const handleWeightSubmit = async (e) => {
    e.preventDefault()
    if (!weightForm.weight || !weightForm.date) {
      showErrorModal('Please fill in all fields')
      return
    }

    try {
      await addProgressLog({
        weight: parseFloat(weightForm.weight),
        date: weightForm.date,
      }).unwrap()
      showSuccessModal('Weight logged successfully!')
      setShowWeightModal(false)
      setWeightForm({ weight: '', date: new Date().toISOString().split('T')[0] })
      refetch()
    } catch (error) {
      showErrorModal(error?.data?.message || 'Failed to log weight')
    }
  }

  const handleBmiSubmit = async (e) => {
    e.preventDefault()

    if (!bmiForm.weight || !bmiForm.height || !bmiForm.date) {
      showErrorModal('Please fill in weight, height, and date')
      return
    }

    try {
      await addProgressLog({
        weight: parseFloat(bmiForm.weight),
        height: parseFloat(bmiForm.height),
        date: bmiForm.date,
        notes: bmiValue ? `BMI recorded: ${bmiValue}` : undefined,
      }).unwrap()

      showSuccessModal('BMI calculated and recorded successfully!')
      setShowBmiModal(false)
      setBmiForm({ weight: '', height: '', date: new Date().toISOString().split('T')[0] })
      refetch()
    } catch (error) {
      showErrorModal(error?.data?.message || 'Failed to record BMI')
    }
  }

  // Handle measurements submission
  const handleMeasurementsSubmit = async (e) => {
    e.preventDefault()
    if (!measurementsForm.waist || !measurementsForm.chest || !measurementsForm.hips) {
      showErrorModal('Please fill in all measurements')
      return
    }

    try {
      await addProgressLog({
        measurements: {
          waist: parseFloat(measurementsForm.waist),
          chest: parseFloat(measurementsForm.chest),
          hips: parseFloat(measurementsForm.hips),
        },
        date: measurementsForm.date,
      }).unwrap()
      showSuccessModal('Measurements added successfully!')
      setShowMeasurementsModal(false)
      setMeasurementsForm({ waist: '', chest: '', hips: '', date: new Date().toISOString().split('T')[0] })
      refetch()
    } catch (error) {
      showErrorModal(error?.data?.message || 'Failed to add measurements')
    }
  }

  // Handle photo upload
  const handlePhotoUpload = async (e) => {
    e.preventDefault()
    showInfoModal('Photo upload functionality coming soon!')
    setShowPhotoModal(false)
  }

  return (
    <>
    <UserLayout>
      {/* Page Header */}
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-foreground">Progress</h1>
        <p className="text-sm text-muted-foreground">Track your journey</p>
      </div>
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
          <div className="rounded-xl border border-border bg-card p-6">
            <p className="text-sm text-muted-foreground mb-2">Current Weight</p>
            <p className="text-3xl font-bold text-foreground mb-1">{currentWeight} kg</p>
            <div className={`flex items-center gap-1 text-sm ${weightDelta <= 0 ? 'text-primary' : 'text-orange-500'}`}>
              {weightDelta <= 0 ? <TrendingDown className="w-4 h-4" /> : <TrendingUp className="w-4 h-4" />}
              <span>
                {Math.abs(weightDelta).toFixed(1)} kg {weightDelta <= 0 ? 'lost' : 'gained'}
              </span>
            </div>
          </div>

          <div className="rounded-xl border border-border bg-card p-6">
            <p className="text-sm text-muted-foreground mb-2">Goal Weight</p>
            <p className="text-3xl font-bold text-foreground mb-1">{goalWeight} kg</p>
            <p className="text-sm text-muted-foreground">
              {(currentWeight - goalWeight).toFixed(1)} kg to go
            </p>
          </div>

          <div className="rounded-xl border border-border bg-card p-6">
            <p className="text-sm text-muted-foreground mb-2">Progress</p>
            <p className="text-3xl font-bold text-foreground mb-2">{progress.toFixed(0)}%</p>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-linear-to-r from-primary to-accent transition-all duration-500"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>
        </div>

        {/* BMI Card */}
        <div className="rounded-xl border border-border bg-card p-6 mb-8">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-muted-foreground mb-2">Current BMI</p>
              <p className="text-3xl font-bold text-foreground mb-1">
                {currentBmi > 0 ? currentBmi : '--'}
              </p>
              <p className="text-sm text-muted-foreground">
                {currentBmi > 0 ? (
                  currentBmi < 18.5 ? 'Underweight' : currentBmi < 25 ? 'Normal' : currentBmi < 30 ? 'Overweight' : 'Obese'
                ) : (
                  'No BMI recorded yet'
                )}
              </p>
            </div>
            <button
              onClick={() => setShowBmiModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
            >
              <Calculator className="w-4 h-4" />
              Calculate BMI
            </button>
          </div>
        </div>

        {/* View Tabs */}
        <div className="flex gap-2 mb-6 p-1 bg-muted rounded-lg w-fit">
          {[
            { value: 'weight', label: 'Weight' },
            { value: 'measurements', label: 'Measurements' },
            { value: 'photos', label: 'Photos' },
          ].map((tab) => (
            <button
              key={tab.value}
              onClick={() => setView(tab.value)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-150 ${
                view === tab.value
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Content */}
        {view === 'weight' && (
          <div className="space-y-6">
            {/* Chart */}
            <div className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg font-semibold text-foreground">Weight Trend</h2>
                <button 
                  onClick={() => setShowWeightModal(true)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                >
                  <Plus className="w-4 h-4" />
                  Log Weight
                </button>
              </div>

              {/* Recharts Line Chart */}
              {weightData.length > 0 ? (
                <div className="w-full h-80">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={weightData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                      <XAxis 
                        dataKey="date"
                        stroke="#6b7280"
                        style={{ fontSize: '12px' }}
                        tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                      />
                      <YAxis 
                        stroke="#6b7280"
                        style={{ fontSize: '12px' }}
                        domain={[yAxisMin, yAxisMax]}
                        label={{ value: 'Weight (kg)', angle: -90, position: 'insideLeft' }}
                      />
                      <Tooltip 
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          border: '1px solid #e5e7eb',
                          borderRadius: '6px',
                          color: '#000000',
                          boxShadow: '0 4px 6px rgba(0, 0, 0, 0.1)'
                        }}
                        formatter={(value) => [`${value} kg`, 'Weight']}
                        labelFormatter={(date) => new Date(date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                      />
                      <Line 
                        type="monotone" 
                        dataKey="weight" 
                        stroke="#22c55e" 
                        strokeWidth={3}
                        dot={{ fill: '#22c55e', r: 6, strokeWidth: 2, stroke: '#ffffff' }}
                        activeDot={{ r: 8, strokeWidth: 2, stroke: '#ffffff' }}
                        isAnimationActive={true}
                        animationDuration={800}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="h-80 flex items-center justify-center text-muted-foreground">
                  <div className="text-center">
                    <p className="text-sm">No weight data yet</p>
                    <p className="text-xs mt-2">Click "Log Weight" to start tracking</p>
                  </div>
                </div>
              )}
            </div>

            {/* History */}
            <div className="rounded-xl border border-border bg-card p-6">
              <h2 className="text-lg font-semibold text-foreground mb-4">History</h2>
              <div className="space-y-3">
                {weightData.slice().reverse().map((data, i) => {
                  const change = i < weightData.length - 1 ? data.weight - weightData[weightData.length - 2 - i].weight : 0
                  return (
                    <div key={i} className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
                      <div>
                        <p className="font-medium text-foreground">{data.weight} kg</p>
                        <p className="text-sm text-muted-foreground">
                          {new Date(data.date).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}
                        </p>
                      </div>
                      {change !== 0 && (
                        <div className={`flex items-center gap-1 text-sm ${change < 0 ? 'text-primary' : 'text-orange-500'}`}>
                          {change < 0 ? <TrendingDown className="w-4 h-4" /> : <TrendingUp className="w-4 h-4" />}
                          <span>{Math.abs(change).toFixed(1)} kg</span>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          </div>
        )}

        {view === 'measurements' && (
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-foreground">Body Measurements</h2>
              <button 
                onClick={() => setShowMeasurementsModal(true)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
              >
                <Plus className="w-4 h-4" />
                Add Measurements
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {[
                { label: 'Waist', value: '85 cm', change: '-3 cm' },
                { label: 'Chest', value: '98 cm', change: '+1 cm' },
                { label: 'Hips', value: '95 cm', change: '-2 cm' },
              ].map((m, i) => (
                <div key={i} className="p-4 rounded-lg bg-muted/50 border border-border">
                  <p className="text-sm text-muted-foreground mb-1">{m.label}</p>
                  <p className="text-2xl font-bold text-foreground mb-1">{m.value}</p>
                  <p className="text-sm text-primary">{m.change}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {view === 'photos' && (
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-semibold text-foreground">Progress Photos</h2>
              <button 
                onClick={() => setShowPhotoModal(true)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
              >
                <Camera className="w-4 h-4" />
                Upload Photo
              </button>
            </div>

            <div className="text-center py-12 text-muted-foreground">
              <Camera className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p className="text-sm">No photos uploaded yet</p>
              <p className="text-xs mt-2">Track your transformation with progress photos</p>
            </div>
          </div>
        )}

        {/* Weight Modal */}
        {showWeightModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-card rounded-xl border border-border p-6 w-full max-w-md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground">Log Weight</h3>
                <button 
                  onClick={() => setShowWeightModal(false)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <form onSubmit={handleWeightSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Weight (kg)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={weightForm.weight}
                    onChange={(e) => setWeightForm({ ...weightForm, weight: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Enter your weight"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Date
                  </label>
                  <input
                    type="date"
                    value={weightForm.date}
                    onChange={(e) => setWeightForm({ ...weightForm, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    required
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowWeightModal(false)}
                    className="flex-1 px-4 py-2 rounded-md border border-border text-foreground hover:bg-muted transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isAdding}
                    className="flex-1 px-4 py-2 rounded-md bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    {isAdding ? 'Logging...' : 'Log Weight'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Measurements Modal */}
        {showMeasurementsModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-card rounded-xl border border-border p-6 w-full max-w-md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground">Add Measurements</h3>
                <button 
                  onClick={() => setShowMeasurementsModal(false)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <form onSubmit={handleMeasurementsSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Waist (cm)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={measurementsForm.waist}
                    onChange={(e) => setMeasurementsForm({ ...measurementsForm, waist: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Enter waist measurement"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Chest (cm)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={measurementsForm.chest}
                    onChange={(e) => setMeasurementsForm({ ...measurementsForm, chest: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Enter chest measurement"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Hips (cm)
                  </label>
                  <input
                    type="number"
                    step="0.1"
                    value={measurementsForm.hips}
                    onChange={(e) => setMeasurementsForm({ ...measurementsForm, hips: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Enter hips measurement"
                    required
                  />
                </div>
                
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Date
                  </label>
                  <input
                    type="date"
                    value={measurementsForm.date}
                    onChange={(e) => setMeasurementsForm({ ...measurementsForm, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    required
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowMeasurementsModal(false)}
                    className="flex-1 px-4 py-2 rounded-md border border-border text-foreground hover:bg-muted transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isAdding}
                    className="flex-1 px-4 py-2 rounded-md bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    {isAdding ? 'Adding...' : 'Add Measurements'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* BMI Modal */}
        {showBmiModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-card rounded-xl border border-border p-6 w-full max-w-md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground">BMI Calculator</h3>
                <button
                  onClick={() => setShowBmiModal(false)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form onSubmit={handleBmiSubmit} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Weight (kg)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={bmiForm.weight}
                    onChange={(e) => setBmiForm({ ...bmiForm, weight: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Enter weight"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Height (cm)</label>
                  <input
                    type="number"
                    step="0.1"
                    value={bmiForm.height}
                    onChange={(e) => setBmiForm({ ...bmiForm, height: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    placeholder="Enter height"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">Date</label>
                  <input
                    type="date"
                    value={bmiForm.date}
                    onChange={(e) => setBmiForm({ ...bmiForm, date: e.target.value })}
                    className="w-full px-3 py-2 rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary"
                    required
                  />
                </div>

                {bmiValue && (
                  <div className="p-3 rounded-lg bg-primary/10 border border-primary/20">
                    <p className="text-sm text-foreground">
                      BMI: <span className="font-semibold">{bmiValue}</span>
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">Category: {bmiCategory}</p>
                  </div>
                )}

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowBmiModal(false)}
                    className="flex-1 px-4 py-2 rounded-md border border-border text-foreground hover:bg-muted transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={isAdding}
                    className="flex-1 px-4 py-2 rounded-md bg-primary text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-50"
                  >
                    {isAdding ? 'Saving...' : 'Save BMI'}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Photo Upload Modal */}
        {showPhotoModal && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
            <div className="bg-card rounded-xl border border-border p-6 w-full max-w-md">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold text-foreground">Upload Progress Photo</h3>
                <button 
                  onClick={() => setShowPhotoModal(false)}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              
              <form onSubmit={handlePhotoUpload} className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">
                    Select Photo
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    className="w-full px-3 py-2 rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary file:mr-4 file:py-2 file:px-4 file:rounded-md file:border-0 file:text-sm file:font-semibold file:bg-primary file:text-primary-foreground hover:file:opacity-90"
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <button
                    type="button"
                    onClick={() => setShowPhotoModal(false)}
                    className="flex-1 px-4 py-2 rounded-md border border-border text-foreground hover:bg-muted transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="flex-1 px-4 py-2 rounded-md bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                  >
                    Upload Photo
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
    </UserLayout>

      {/* Confirmation Modal */}
      <ConfirmationModal
        isOpen={modal.isOpen}
        onClose={() => setModal(prev => ({ ...prev, isOpen: false }))}
        onConfirm={modal.onConfirm || (() => setModal(prev => ({ ...prev, isOpen: false })))}
        type={modal.type}
        title={modal.title}
        message={modal.message}
        confirmText={modal.confirmText}
        cancelText={modal.cancelText}
      />
    </>
  )
}
