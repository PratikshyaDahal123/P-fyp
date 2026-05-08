import { Droplet, Plus, Minus } from 'lucide-react'
import UserLayout from '../../components/UserLayout'
import { useGetWaterQuery, useAddWaterMutation, useDeleteWaterEntryMutation } from '../../services/lifestyleApi'
import { useSelector } from 'react-redux'
import { selectUser } from '../../store/authSlice'

export default function WaterTrackingPage() {
  const user = useSelector(selectUser)
  const today = new Date().toISOString().split('T')[0]
  
  const { data: waterData } = useGetWaterQuery({ date: today })
  const [addWater] = useAddWaterMutation()
  const [deleteWaterEntry] = useDeleteWaterEntryMutation()

  const water = {
    consumed: Math.round((waterData?.data?.totalIntake || 0) / 250),
    goal: user?.dailyWaterGoal || 8
  }
  
  const progress = (water.consumed / water.goal) * 100

  const addWaterGlass = async (glasses) => {
    try {
      await addWater({
        date: today,
        amount: glasses * 250,
        time: new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })
      }).unwrap()
    } catch (error) {
      console.error('Failed to add water:', error)
    }
  }

  const removeWaterGlass = async () => {
    try {
      const entries = waterData?.data?.entries || []
      if (entries.length > 0) {
        const lastEntry = entries[entries.length - 1]
        await deleteWaterEntry({ 
          date: today, 
          entryId: lastEntry._id || lastEntry.id 
        }).unwrap()
      }
    } catch (error) {
      console.error('Failed to remove water:', error)
    }
  }

  const history = waterData?.data?.entries || []

  return (
    <UserLayout>
      <div>
        {/* Page Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Water Tracking</h1>
          <p className="text-sm text-muted-foreground">Stay hydrated</p>
        </div>
        {/* Main Card */}
        <div className="rounded-xl border border-border bg-card p-8 mb-6">
          {/* Visual Progress */}
          <div className="flex flex-col items-center mb-8">
            <div className="relative w-48 h-48 mb-6">
              <svg className="w-full h-full transform -rotate-90">
                <circle
                  cx="96"
                  cy="96"
                  r="88"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="12"
                  className="text-muted"
                />
                <circle
                  cx="96"
                  cy="96"
                  r="88"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="12"
                  className="text-primary transition-all duration-500"
                  strokeDasharray={`${(progress / 100) * 553} 553`}
                />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center">
                  <Droplet className="w-16 h-16 text-primary mx-auto mb-2" />
                  <p className="text-4xl font-bold text-foreground">{water.consumed}</p>
                  <p className="text-sm text-muted-foreground">of {water.goal} glasses</p>
                </div>
              </div>
            </div>

            <p className="text-lg font-medium text-foreground mb-1">
              {water.consumed >= water.goal
                ? '🎉 Goal achieved!'
                : `${water.goal - water.consumed} more to go!`}
            </p>
            <p className="text-sm text-muted-foreground">
              {(water.consumed * 250).toLocaleString()} ml / {(water.goal * 250).toLocaleString()}{' '}
              ml
            </p>
          </div>

          {/* Quick Actions */}
          <div className="grid grid-cols-3 gap-3 mb-6">
            <button
              onClick={() => addWaterGlass(1)}
              className="p-4 rounded-lg border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              <p className="text-2xl font-bold text-foreground mb-1">+1</p>
              <p className="text-xs text-muted-foreground">250 ml</p>
            </button>
            <button
              onClick={() => addWaterGlass(2)}
              className="p-4 rounded-lg border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              <p className="text-2xl font-bold text-foreground mb-1">+2</p>
              <p className="text-xs text-muted-foreground">500 ml</p>
            </button>
            <button
              onClick={() => addWaterGlass(4)}
              className="p-4 rounded-lg border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors"
            >
              <p className="text-2xl font-bold text-foreground mb-1">+4</p>
              <p className="text-xs text-muted-foreground">1 L</p>
            </button>
          </div>

          {/* Custom Amount */}
          <div className="flex items-center gap-3">
            <button
              onClick={removeWaterGlass}
              className="w-12 h-12 rounded-lg border border-input bg-background hover:bg-accent hover:text-accent-foreground transition-colors flex items-center justify-center"
            >
              <Minus className="w-5 h-5" />
            </button>
            <div className="flex-1 text-center py-3 rounded-lg bg-muted">
              <p className="text-lg font-semibold text-foreground">
                {water.consumed} glasses today
              </p>
            </div>
            <button
              onClick={() => addWaterGlass(1)}
              className="w-12 h-12 rounded-lg bg-primary text-primary-foreground hover:opacity-90 transition-opacity flex items-center justify-center"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* History */}
        <div className="rounded-xl border border-border bg-card p-6">
          <h2 className="text-lg font-semibold text-foreground mb-4">Today's History</h2>
          {history.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-4">No water logged yet today</p>
          ) : (
            <div className="space-y-3">
              {history.map((entry, i) => {
                const time = new Date(entry.timestamp).toLocaleTimeString('en-US', {
                  hour: '2-digit',
                  minute: '2-digit'
                })
                const glasses = Math.round((entry.amount || 250) / 250)
                return (
                  <div
                    key={entry._id || entry.id || i}
                    className="flex items-center justify-between p-3 rounded-lg bg-muted/50"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                        <Droplet className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="text-sm font-medium text-foreground">
                          {glasses} {glasses === 1 ? 'glass' : 'glasses'}
                        </p>
                        <p className="text-xs text-muted-foreground">{time}</p>
                      </div>
                    </div>
                    <span className="text-sm text-muted-foreground">{glasses * 250} ml</span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </UserLayout>
  )
}
