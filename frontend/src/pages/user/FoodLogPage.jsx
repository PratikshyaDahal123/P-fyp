import { useState } from 'react'
import { Plus, Search, Edit2, Trash2, ChevronLeft, ChevronRight } from 'lucide-react'
import UserLayout from '../../components/UserLayout'
import ConfirmationModal from '../../components/ConfirmationModal'
import { useGetFoodLogQuery, useAddMealMutation, useDeleteMealMutation } from '../../services/foodLogApi'

export default function FoodLogPage() {
  const [selectedDate, setSelectedDate] = useState(new Date())
  const [showAddDialog, setShowAddDialog] = useState(false)
  const [selectedMeal, setSelectedMeal] = useState('breakfast')
  const [newFood, setNewFood] = useState({ name: '', protein: '', carbs: '', fat: '', fiber: '' })
  const [modal, setModal] = useState({ isOpen: false, type: 'info', title: '', message: '', onConfirm: null })

  const dateString = selectedDate.toISOString().split('T')[0]
  const { data: foodLogData } = useGetFoodLogQuery({ date: dateString })
  const [addMeal, { isLoading: isAddingMeal }] = useAddMealMutation()
  const [deleteMeal] = useDeleteMealMutation()

  const mealEntries = foodLogData?.data?.meals || []

  const meals = {
    breakfast: mealEntries
      .filter((m) => m.mealType === 'breakfast')
      .flatMap((m) => (Array.isArray(m.foods) && m.foods.length > 0
        ? m.foods.map((f) => ({ ...f, mealId: m._id }))
        : [{ ...m, mealId: m._id }])),
    lunch: mealEntries
      .filter((m) => m.mealType === 'lunch')
      .flatMap((m) => (Array.isArray(m.foods) && m.foods.length > 0
        ? m.foods.map((f) => ({ ...f, mealId: m._id }))
        : [{ ...m, mealId: m._id }])),
    snack: mealEntries
      .filter((m) => m.mealType === 'snack')
      .flatMap((m) => (Array.isArray(m.foods) && m.foods.length > 0
        ? m.foods.map((f) => ({ ...f, mealId: m._id }))
        : [{ ...m, mealId: m._id }])),
    dinner: mealEntries
      .filter((m) => m.mealType === 'dinner')
      .flatMap((m) => (Array.isArray(m.foods) && m.foods.length > 0
        ? m.foods.map((f) => ({ ...f, mealId: m._id }))
        : [{ ...m, mealId: m._id }])),
  }

  const totalCalories = Object.values(meals)
    .flat()
    .reduce((sum, food) => sum + (food.calories || 0), 0)

  // Helper functions for modals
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

  const formatDate = (date) => {
    return date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
  }

  const showConfirmationModal = (title, message, onConfirm) => {
    setModal({
      isOpen: true,
      type: 'warning',
      title,
      message,
      confirmText: 'Yes, Delete',
      onConfirm: () => {
        onConfirm()
        setModal(prev => ({ ...prev, isOpen: false }))
      }
    })
  }

  const handleDeleteMeal = async (mealId) => {
    try {
      await deleteMeal({ date: dateString, mealId }).unwrap()
    } catch (error) {
      console.error('Failed to delete meal:', error)
      showErrorModal('Failed to delete meal. Please try again.')
    }
  }

  const confirmDeleteMeal = (mealId, foodName) => {
    showConfirmationModal(
      'Delete Food Item',
      `Are you sure you want to delete "${foodName}" from your meal? This action cannot be undone.`,
      () => handleDeleteMeal(mealId)
    )
  }

  const changeDate = (days) => {
    const newDate = new Date(selectedDate)
    newDate.setDate(newDate.getDate() + days)
    setSelectedDate(newDate)
  }

  const handleAddFood = (mealType) => {
    setSelectedMeal(mealType)
    setNewFood({ name: '', protein: '', carbs: '', fat: '', fiber: '' })
    setShowAddDialog(true)
  }

  const handleCreateFood = async () => {
    if (!newFood.name.trim()) {
      showInfoModal('Please provide a food name to continue.')
      return
    }

    // Auto-calculate calories from macros
    const protein = Number(newFood.protein) || 0
    const carbs = Number(newFood.carbs) || 0
    const fat = Number(newFood.fat) || 0
    const fiber = Number(newFood.fiber) || 0
    
    const calculatedCalories = (protein * 4) + (carbs * 4) + (fat * 9)

    try {
      await addMeal({
        date: dateString,
        mealType: selectedMeal,
        foods: [
          {
            name: newFood.name.trim(),
            calories: Math.round(calculatedCalories),
            protein,
            carbs,
            fat,
            fiber,
          },
        ],
      }).unwrap()
      setShowAddDialog(false)
      setNewFood({ name: '', protein: '', carbs: '', fat: '', fiber: '' })
    } catch (error) {
      console.error('Failed to add food:', error)
      showErrorModal(error?.data?.message || 'Failed to add food. Please try again.')
    }
  }

  return (
    <UserLayout>
      <div>
        {/* Page Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Food Log</h1>
          <p className="text-sm text-muted-foreground">Track your meals</p>
        </div>
        {/* Date Selector */}
        <div className="flex items-center justify-between mb-6 p-4 rounded-xl border border-border bg-card">
          <button
            onClick={() => changeDate(-1)}
            className="p-2 rounded-lg hover:bg-muted transition-colors"
          >
            <ChevronLeft className="w-5 h-5 text-foreground" />
          </button>
          <div className="text-center">
            <p className="text-lg font-semibold text-foreground">{formatDate(selectedDate)}</p>
            <p className="text-sm text-muted-foreground">{totalCalories} kcal total</p>
          </div>
          <button
            onClick={() => changeDate(1)}
            className="p-2 rounded-lg hover:bg-muted transition-colors"
          >
            <ChevronRight className="w-5 h-5 text-foreground" />
          </button>
        </div>

        {/* Meals */}
        <div className="space-y-6">
          {Object.entries(meals).map(([mealType, foods]) => (
            <div key={mealType} className="rounded-xl border border-border bg-card p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold text-foreground capitalize">
                  {mealType === 'snack' ? 'Snacks' : mealType}
                </h2>
                <button
                  onClick={() => handleAddFood(mealType)}
                  className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md text-sm font-medium bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
                >
                  <Plus className="w-4 h-4" />
                  Add Food
                </button>
              </div>

              {foods.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <p className="text-sm">No foods logged yet</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {foods.map((food) => (
                    <div
                      key={food._id || food.id || `${food.mealId}-${food.name}`}
                      className="flex items-center justify-between p-4 rounded-lg bg-muted/50"
                    >
                      <div className="flex-1">
                        <p className="font-medium text-foreground">{food.name || food.foodName}</p>
                        <p className="text-sm text-muted-foreground">
                          P: {Math.round(food.protein || 0)}g • C: {Math.round(food.carbs || 0)}g • F: {Math.round(food.fat || 0)}g{food.fiber ? ` • Fiber: ${Math.round(food.fiber)}g` : ''}
                        </p>
                      </div>
                      <div className="flex items-center gap-4">
                        <span className="text-lg font-semibold text-foreground">
                          {Math.round(food.calories || 0)} kcal
                        </span>
                        <div className="flex gap-2">
                          <button className="p-2 rounded-lg hover:bg-muted transition-colors">
                            <Edit2 className="w-4 h-4 text-muted-foreground hover:text-foreground" />
                          </button>
                          <button 
                            onClick={() => confirmDeleteMeal(food.mealId || food._id || food.id, food.name || food.foodName)}
                            className="p-2 rounded-lg hover:bg-muted transition-colors"
                          >
                            <Trash2 className="w-4 h-4 text-muted-foreground hover:text-destructive" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {foods.length > 0 && (
                <div className="mt-4 pt-4 border-t border-border flex justify-between">
                  <span className="font-medium text-foreground">Total</span>
                  <span className="font-semibold text-primary">
                    {foods.reduce((sum, f) => sum + (f.calories || 0), 0)} kcal
                  </span>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Add Food Dialog */}
        {showAddDialog && (
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50 animate-in fade-in duration-200">
            <div className="bg-card rounded-xl border border-border max-w-lg w-full p-6 animate-in zoom-in duration-200">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                Add Food to {selectedMeal}
              </h3>

              <div className="space-y-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <input
                    type="text"
                    placeholder="Food name"
                    value={newFood.name}
                    onChange={(e) => setNewFood((prev) => ({ ...prev, name: e.target.value }))}
                    className="flex h-10 w-full rounded-md border border-input bg-background pl-10 pr-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="number"
                    min="0"
                    placeholder="Protein (g)"
                    value={newFood.protein}
                    onChange={(e) => setNewFood((prev) => ({ ...prev, protein: e.target.value }))}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Carbs (g)"
                    value={newFood.carbs}
                    onChange={(e) => setNewFood((prev) => ({ ...prev, carbs: e.target.value }))}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Fat (g)"
                    value={newFood.fat}
                    onChange={(e) => setNewFood((prev) => ({ ...prev, fat: e.target.value }))}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                  />
                  <input
                    type="number"
                    min="0"
                    placeholder="Fiber (g)"
                    value={newFood.fiber}
                    onChange={(e) => setNewFood((prev) => ({ ...prev, fiber: e.target.value }))}
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
                  />
                </div>

                <p className="text-xs text-muted-foreground">
                  ⚡ Calories are automatically calculated: P×4 + C×4 + F×9
                </p>

                <div className="flex gap-3">
                  <button
                    onClick={() => setShowAddDialog(false)}
                    className="flex-1 inline-flex h-10 items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium hover:bg-accent hover:text-accent-foreground transition-colors"
                  >
                    Cancel
                  </button>
                  <button
                    onClick={handleCreateFood}
                    disabled={isAddingMeal}
                    className="flex-1 inline-flex h-10 items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:opacity-90 transition-opacity disabled:opacity-60"
                  >
                    {isAddingMeal ? 'Adding...' : 'Add Food'}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Confirmation Modal */}
        <ConfirmationModal
          isOpen={modal.isOpen}
          onClose={() => setModal(prev => ({ ...prev, isOpen: false }))}
          onConfirm={modal.onConfirm}
          type={modal.type}
          title={modal.title}
          message={modal.message}
          confirmText={modal.confirmText || 'OK'}
          cancelText={modal.type === 'warning' ? 'Cancel' : 'Close'}
          confirmButtonStyle={modal.type === 'warning' ? 'destructive' : 'primary'}
        />
      </div>
    </UserLayout>
  )
}
