import { createElement, useEffect, useLayoutEffect, useRef } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { 
  Plus, Scan, Droplet, Dumbbell, Calendar,
  Home, BarChart3, Settings, User, X, Target, Lock, LogOut,
  Utensils, TrendingUp, Users, Moon, Trophy, MessageSquare
} from 'lucide-react'
import { useSelector, useDispatch } from 'react-redux'
import { selectUser, logout } from '../store/authSlice'
import { useGetWaterQuery, useGetLifestyleSummaryQuery } from '../services/lifestyleApi'
import { useGetUnreadCountsQuery } from '../services/chatApi'
import { useSocket } from '../store/SocketContext'

const SidebarLink = ({ to, icon, label, badge, onClick, isButton, isActive }) => {
  const baseClass = `flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200 group ${
    isActive 
      ? 'bg-primary/10 text-primary font-medium' 
      : 'text-foreground/70 hover:text-foreground hover:bg-muted/50'
  }`
  
  if (isButton) {
    return (
      <button onClick={onClick} className={`${baseClass} w-full text-left`}>
        {createElement(icon, {
          className: `w-5 h-5 transition-transform duration-200 group-hover:scale-110 ${isActive ? 'text-primary' : ''}`
        })}
        <span className="text-sm flex-1">{label}</span>
        {badge && (
          <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium">
            {badge}
          </span>
        )}
      </button>
    )
  }
  
  return (
    <Link to={to} onClick={onClick} className={baseClass}>
      {createElement(icon, {
        className: `w-5 h-5 transition-transform duration-200 group-hover:scale-110 ${isActive ? 'text-primary' : ''}`
      })}
      <span className="text-sm flex-1">{label}</span>
      {badge && (
        <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-medium">
          {badge}
        </span>
      )}
    </Link>
  )
}

export default function UserSidebar({ sidebarOpen, setSidebarOpen }) {
  const dispatch = useDispatch()
  const user = useSelector(selectUser)
  const location = useLocation()
  const sidebarRef = useRef(null)
  const sidebarScrollKey = 'nutritrack-user-sidebar-scroll'
  const { socket } = useSocket()

  const saveSidebarScrollPosition = () => {
    const sidebarEl = sidebarRef.current
    if (!sidebarEl) return
    sessionStorage.setItem(sidebarScrollKey, String(sidebarEl.scrollTop))
  }

  const handleNavLinkClick = () => {
    saveSidebarScrollPosition()
    if (window.innerWidth < 1024) {
      setSidebarOpen(false)
    }
  }
  
  const today = new Date().toISOString().split('T')[0]
  
  // Add refetchOnMountOrArgChange and refetchOnFocus for real-time updates
  const { data: waterData } = useGetWaterQuery(
    { date: today },
    { 
      refetchOnMountOrArgChange: true,
      refetchOnFocus: true
    }
  )
  const { data: summaryData } = useGetLifestyleSummaryQuery(
    { days: 7 },
    { 
      refetchOnMountOrArgChange: true,
      refetchOnFocus: true
    }
  )
  
  // Get unread message counts
  const { data: unreadData, refetch: refetchUnread } = useGetUnreadCountsQuery(undefined, {
    refetchOnMountOrArgChange: true,
  })
  
  const summary = summaryData?.data || null

  const water = {
    consumed: Math.round((waterData?.data?.totalIntake || 0) / 250), // Convert ml to glasses
    goal: user?.dailyWaterGoal || 8
  }

  const currentStreak = summary?.nutrition?.daysLogged || 0
  const goalsHitThisWeek = (summary?.nutrition?.calGoalHitDays || 0) + (summary?.water?.goalHitDays || 0)
  
  // Calculate total unread messages
  const totalUnreadMessages = unreadData?.data?.reduce((sum, item) => sum + item.unreadCount, 0) || 0

  // Listen for real-time updates
  useEffect(() => {
    if (socket) {
      const handleNewMessage = () => refetchUnread()
      
      socket.on('message:received', handleNewMessage)
      
      return () => {
        socket.off('message:received', handleNewMessage)
      }
    }
  }, [socket, refetchUnread])

  const isActive = (path) => location.pathname === path

  const handleLogout = () => {
    dispatch(logout())
  }

  useLayoutEffect(() => {
    const sidebarEl = sidebarRef.current
    if (!sidebarEl) return

    const savedScroll = Number(sessionStorage.getItem(sidebarScrollKey))
    if (Number.isFinite(savedScroll) && savedScroll >= 0) {
      sidebarEl.scrollTop = savedScroll
    }

    const rafId = window.requestAnimationFrame(() => {
      const latest = Number(sessionStorage.getItem(sidebarScrollKey))
      if (Number.isFinite(latest) && latest >= 0) {
        sidebarEl.scrollTop = latest
      }
    })

    const saveScrollPosition = () => {
      sessionStorage.setItem(sidebarScrollKey, String(sidebarEl.scrollTop))
    }

    sidebarEl.addEventListener('scroll', saveScrollPosition)
    window.addEventListener('beforeunload', saveScrollPosition)

    return () => {
      saveScrollPosition()
      window.cancelAnimationFrame(rafId)
      window.removeEventListener('beforeunload', saveScrollPosition)
      sidebarEl.removeEventListener('scroll', saveScrollPosition)
    }
  }, [])

  return (
    <>
      {/* Mobile sidebar overlay */}
      {sidebarOpen && (
        <div 
          className="fixed inset-0 bg-black/50 z-40 lg:hidden backdrop-blur-sm transition-opacity duration-300"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        ref={sidebarRef}
        className={`
        fixed lg:relative top-0 left-0 z-50 lg:z-auto
        w-72 h-screen lg:h-full bg-card border-r border-border
        transform transition-transform duration-300 ease-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        flex flex-col overflow-y-auto shrink-0
      `}
      >
        {/* Profile section */}
        <div className="p-6 border-b border-border">
          <button 
            className="lg:hidden absolute top-4 right-4 p-2 rounded-lg hover:bg-muted/50"
            onClick={() => setSidebarOpen(false)}
          >
            <X className="w-5 h-5" />
          </button>
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-primary to-accent flex items-center justify-center text-white text-xl font-bold shadow-lg shadow-primary/20 overflow-hidden">
              {user?.profilePicture?.url ? (
                <img 
                  src={user.profilePicture.url} 
                  alt={user.name} 
                  className="w-full h-full object-cover rounded-2xl"
                />
              ) : (
                user?.name?.charAt(0) || 'U'
              )}
            </div>
            <div>
              <p className="font-semibold text-foreground">{user?.name || 'User'}</p>
              <p className="text-xs text-muted-foreground">Health Enthusiast</p>
            </div>
          </div>
          
          {/* Quick stats in sidebar */}
          <div className="mt-4 grid grid-cols-2 gap-2">
            <div className="p-3 rounded-xl bg-primary/5 text-center">
              <p className="text-lg font-bold text-primary">{currentStreak}</p>
              <p className="text-xs text-muted-foreground">Day Streak</p>
            </div>
            <div className="p-3 rounded-xl bg-accent/5 text-center">
              <p className="text-lg font-bold text-accent">{goalsHitThisWeek}</p>
              <p className="text-xs text-muted-foreground">Goals Hit</p>
            </div>
          </div>
        </div>

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-4 mb-2">Quick Actions</p>
          <SidebarLink to="/food-log" icon={Plus} label="Log Food" onClick={handleNavLinkClick} isActive={isActive('/food-log')} />
          <SidebarLink to="/food-scanner" icon={Scan} label="Scan Food" onClick={handleNavLinkClick} isActive={isActive('/food-scanner')} />
          <SidebarLink to="/water-tracking" icon={Droplet} label="Water Tracking" badge={`${water.consumed}/${water.goal}`} onClick={handleNavLinkClick} isActive={isActive('/water-tracking')} />
          
          <div className="h-px bg-border my-4" />
          
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider px-4 mb-2">Navigation</p>
          <SidebarLink to="/dashboard" icon={Home} label="Dashboard" onClick={handleNavLinkClick} isActive={isActive('/dashboard')} />
          <SidebarLink to="/progress" icon={BarChart3} label="Progress" onClick={handleNavLinkClick} isActive={isActive('/progress')} />
          <SidebarLink to="/activity-log" icon={Dumbbell} label="Activity Log" onClick={handleNavLinkClick} isActive={isActive('/activity-log')} />
          <SidebarLink to="/goals" icon={Target} label="Goals" onClick={handleNavLinkClick} isActive={isActive('/goals')} />
          <SidebarLink to="/meal-plans" icon={Utensils} label="Meal Plans" onClick={handleNavLinkClick} isActive={isActive('/meal-plans')} />
          <SidebarLink to="/consultations" icon={Calendar} label="Consultations" onClick={handleNavLinkClick} isActive={isActive('/consultations')} />
          <SidebarLink to="/messages" icon={MessageSquare} label="Messages" badge={totalUnreadMessages > 0 ? totalUnreadMessages : null} onClick={handleNavLinkClick} isActive={isActive('/messages')} />
          <SidebarLink to="/achievements" icon={Trophy} label="Achievements" onClick={handleNavLinkClick} isActive={isActive('/achievements')} />
          <SidebarLink to="/sleep-mood" icon={Moon} label="Sleep & Mood" onClick={handleNavLinkClick} isActive={isActive('/sleep-mood')} />
          {/* <SidebarLink to="/community" icon={Users} label="Community" isActive={isActive('/community')} /> */}
          <SidebarLink to="/nutrition-analysis" icon={TrendingUp} label="AI Analysis" onClick={handleNavLinkClick} isActive={isActive('/nutrition-analysis')} />
          
        </nav>

        {/* Settings at bottom */}
        <div className="p-4 border-t border-border">
          <SidebarLink to="/profile" icon={User} label="Profile" onClick={handleNavLinkClick} isActive={isActive('/profile')} />
          <SidebarLink to="/settings" icon={Settings} label="Settings" onClick={handleNavLinkClick} isActive={isActive('/settings')} />
          <SidebarLink to="/privacy" icon={Lock} label="Privacy" onClick={handleNavLinkClick} isActive={isActive('/privacy')} />
          <SidebarLink isButton onClick={handleLogout} icon={LogOut} label="Logout" />
        </div>
      </aside>
    </>
  )
}
