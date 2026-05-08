import { Link, useLocation } from 'react-router-dom'
import { useSelector, useDispatch } from 'react-redux'
import { 
  LayoutDashboard, 
  Calendar, 
  User, 
  LogOut,
  Star,
  MessageSquare,
  Wallet
} from 'lucide-react'
import { logout, selectUser } from '../../store/authSlice'
import nutriLogo from '../../assets/NutriTrack_Logo.png'

export default function DietitianSidebar() {
  const location = useLocation()
  const user = useSelector(selectUser)
  const dispatch = useDispatch()

  const navigationItems = [
    {
      name: 'Dashboard',
      href: '/dietitian/dashboard',
      icon: LayoutDashboard
    },
    {
      name: 'Consultations',
      href: '/dietitian/consultations',
      icon: Calendar
    },
    {
      name: 'Messages',
      href: '/dietitian/messages',
      icon: MessageSquare
    },
    {
      name: 'Earnings',
      href: '/dietitian/earnings',
      icon: Wallet
    },
    {
      name: 'Profile',
      href: '/dietitian/profile',
      icon: User
    }
  ]

  const isActive = (href) => location.pathname === href

  return (
    <div className="bg-card border-r border-border h-screen w-64 flex flex-col fixed left-0 top-0">
      {/* Logo */}
      <div className="p-6 border-b border-border">
        <Link to="/dietitian/dashboard" className="flex items-center gap-2">
          <img src={nutriLogo} alt="NutriTrack" className="h-8 w-auto" />
        </Link>
      </div>

      {/* User Info */}
      <div className="p-4 border-b border-border">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-full bg-primary/15 flex items-center justify-center border border-primary/20 overflow-hidden">
            {user?.profilePicture?.url ? (
              <img 
                src={user.profilePicture.url} 
                alt={user.name} 
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-sm font-bold text-primary">
                {user?.name?.charAt(0)?.toUpperCase() || 'D'}
              </span>
            )}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-foreground truncate">Dr. {user?.name}</p>
            <div className="flex items-center gap-2">
              {user?.dietitianProfile?.isApproved ? (
                <span className="text-xs text-green-600">Approved</span>
              ) : (
                <span className="text-xs text-yellow-600">Pending</span>
              )}
              {user?.dietitianProfile?.rating > 0 && (
                <>
                  <span className="text-xs text-muted-foreground">•</span>
                  <div className="flex items-center gap-1">
                    <Star className="w-3 h-3 text-yellow-500 fill-current" />
                    <span className="text-xs text-muted-foreground">
                      {user.dietitianProfile.rating.toFixed(1)}
                    </span>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-4 space-y-2">
        {navigationItems.map((item) => {
          const IconComponent = item.icon
          return (
            <Link
              key={item.name}
              to={item.href}
              className={`flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors ${
                isActive(item.href)
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted'
              }`}
            >
              <IconComponent className="w-4 h-4" />
              {item.name}
            </Link>
          )
        })}
      </nav>

      {/* Logout */}
      <div className="p-4 border-t border-border">
        <button
          onClick={() => dispatch(logout())}
          className="flex items-center gap-3 px-3 py-2 w-full text-left rounded-lg text-sm font-medium text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
        >
          <LogOut className="w-4 h-4" />
          Logout
        </button>
      </div>
    </div>
  )
}