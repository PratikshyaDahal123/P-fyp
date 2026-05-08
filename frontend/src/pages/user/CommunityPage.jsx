import { Users } from 'lucide-react'
import UserLayout from '../../components/UserLayout'

export default function CommunityPage() {
  return (
    <UserLayout>
      <div>
        {/* Page Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Community</h1>
          <p className="text-sm text-muted-foreground">Connect with others on their journey</p>
        </div>

        {/* Coming Soon */}
        <div className="rounded-xl border border-dashed border-border bg-card p-16 text-center">
          <Users className="w-16 h-16 text-muted-foreground mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-foreground mb-2">Community Coming Soon</h2>
          <p className="text-sm text-muted-foreground max-w-md mx-auto">
            We're building a space where you can share recipes, success stories, and tips with fellow NutriTrack users. Stay tuned!
          </p>
        </div>
      </div>
    </UserLayout>
  )
}
