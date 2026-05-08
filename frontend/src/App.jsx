import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useSelector } from 'react-redux'
import { selectIsLoggedIn, selectUser } from './store/authSlice'
import { SocketProvider } from './store/SocketContext'

// Components
import FloatingChatButton from './components/FloatingChatButton'
import IncomingCallModal from './components/IncomingCallModal'
import AdminRoute from './components/AdminRoute'
import AdminLayout from './components/AdminLayout'
import DietitianRoute from './components/DietitianRoute'
import UserRoute from './components/UserRoute'

// Public pages
import LandingPage from './pages/LandingPage'
import LoginPage from './pages/LoginPage'
import RegisterPage from './pages/RegisterPage'

// Protected pages
import OnboardingPage from './pages/OnboardingPage'
import DashboardPage from './pages/user/DashboardPage'
import FoodLogPage from './pages/user/FoodLogPage'
import FoodScannerPage from './pages/user/FoodScannerPage'
import ProgressPage from './pages/user/ProgressPage'
import NutritionAnalysisPage from './pages/user/NutritionAnalysisPage'
import MealPlansPage from './pages/user/MealPlansPage'
import WaterTrackingPage from './pages/user/WaterTrackingPage'
import ActivityLogPage from './pages/user/ActivityLogPage'
import ConsultationsPage from './pages/user/ConsultationsPage'
import MessagesPage from './pages/user/MessagesPage'
import ChatPage from './pages/user/ChatPage'
import AchievementsPage from './pages/user/AchievementsPage'
import CommunityPage from './pages/user/CommunityPage'
import ProfilePage from './pages/user/ProfilePage'
import SettingsPage from './pages/user/SettingsPage'
import PrivacyPage from './pages/user/PrivacyPage'
import SleepMoodPage from './pages/user/SleepMoodPage'
import GoalsPage from './pages/user/GoalsPage'
import NotificationsPage from './pages/user/NotificationsPage'

// Dietitian-specific pages
import DietitianDashboard from './pages/dietitian/DietitianDashboard'
import DietitianProfile from './pages/dietitian/DietitianProfile'
import DietitianConsultations from './pages/dietitian/DietitianConsultations'
import DietitianMessages from './pages/dietitian/DietitianMessages'
import DietitianEarnings from './pages/dietitian/DietitianEarnings'

// Admin pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage'
import AdminUsersPage from './pages/admin/AdminUsersPage'
import AdminDietitiansPage from './pages/admin/AdminDietitiansPage'
import AdminConsultationsPage from './pages/admin/AdminConsultationsPage'
import AdminWithdrawalsPage from './pages/admin/AdminWithdrawalsPage'
import AdminDemoRequestsPage from './pages/admin/AdminDemoRequestsPage'

// Payment pages
import PaymentSuccess from './pages/PaymentSuccess'
import PaymentFailure from './pages/PaymentFailure'

// Protected Route Wrapper
function ProtectedRoute({ children }) {
  const isLoggedIn = useSelector(selectIsLoggedIn)
  return isLoggedIn ? children : <Navigate to="/login" replace />
}

// Role-based redirect for logged-in users
function RoleBasedRedirect() {
  const user = useSelector(selectUser)
  
  const roleRoutes = {
    user: '/dashboard',
    dietitian: '/dietitian/dashboard',
    admin: '/admin/dashboard'
  }
  
  const redirectRoute = roleRoutes[user?.role] || '/dashboard'
  return <Navigate to={redirectRoute} replace />
}

function App() {
  const isLoggedIn = useSelector(selectIsLoggedIn)

  return (
    <SocketProvider>
      <BrowserRouter>
        <FloatingChatButton />
        <IncomingCallModal />
        <Routes>
        {/* Landing page */}
        <Route path="/" element={<LandingPage />} />

        {/* Public routes */}
        <Route
          path="/login"
          element={isLoggedIn ? <RoleBasedRedirect /> : <LoginPage />}
        />
        <Route
          path="/register"
          element={isLoggedIn ? <RoleBasedRedirect /> : <RegisterPage />}
        />

        {/* Payment callback routes */}
        <Route path="/payment-success" element={<ProtectedRoute><PaymentSuccess /></ProtectedRoute>} />
        <Route path="/payment-failure" element={<ProtectedRoute><PaymentFailure /></ProtectedRoute>} />

        {/* Onboarding - accessible to all logged-in users */}
        <Route path="/onboarding" element={<ProtectedRoute><OnboardingPage /></ProtectedRoute>} />

        {/* User-only routes (dietitians and admins cannot access) */}
        <Route element={<UserRoute />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/food-log" element={<FoodLogPage />} />
          <Route path="/food-scanner" element={<FoodScannerPage />} />
          <Route path="/progress" element={<ProgressPage />} />
          <Route path="/nutrition-analysis" element={<NutritionAnalysisPage />} />
          <Route path="/meal-plans" element={<MealPlansPage />} />
          <Route path="/water-tracking" element={<WaterTrackingPage />} />
          <Route path="/activity-log" element={<ActivityLogPage />} />
          <Route path="/goals" element={<GoalsPage />} />
          <Route path="/consultations" element={<ConsultationsPage />} />
          <Route path="/messages" element={<MessagesPage />} />
          <Route path="/chat" element={<ChatPage />} />
          <Route path="/achievements" element={<AchievementsPage />} />
          <Route path="/sleep-mood" element={<SleepMoodPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/community" element={<CommunityPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/privacy" element={<PrivacyPage />} />
        </Route>

        {/* Dietitian-specific routes */}
        <Route element={<DietitianRoute />}>
          <Route path="/dietitian/dashboard" element={<DietitianDashboard />} />
          <Route path="/dietitian/profile" element={<DietitianProfile />} />
          <Route path="/dietitian/consultations" element={<DietitianConsultations />} />
          <Route path="/dietitian/messages" element={<DietitianMessages />} />
          <Route path="/dietitian/earnings" element={<DietitianEarnings />} />
        </Route>

        {/* Admin routes with layout */}
        <Route element={<AdminRoute />}>
          <Route element={<AdminLayout />}>
            <Route path="/admin/dashboard" element={<AdminDashboardPage />} />
            <Route path="/admin/users" element={<AdminUsersPage />} />
            <Route path="/admin/dietitians" element={<AdminDietitiansPage />} />
            <Route path="/admin/consultations" element={<AdminConsultationsPage />} />
            <Route path="/admin/withdrawals" element={<AdminWithdrawalsPage />} />
            <Route path="/admin/demo-requests" element={<AdminDemoRequestsPage />} />
          </Route>
        </Route>

        {/* Default redirect - role-aware */}
        <Route path="*" element={isLoggedIn ? <RoleBasedRedirect /> : <Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
    </SocketProvider>
  )
}

export default App
