import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Shield, Eye, Users, UserCheck, Share2, Lock, LogOut, Trash2, Save, Check, AlertTriangle } from 'lucide-react'
import { useSelector, useDispatch } from 'react-redux'
import UserLayout from '../../components/UserLayout'
import Toggle from '../../components/Toggle'
import ConfirmationModal from '../../components/ConfirmationModal'
import { selectUser, logout, updateUser } from '../../store/authSlice'
import { useUpdateSettingsMutation, useDeleteMeMutation, useChangePasswordMutation } from '../../services/authApi'

export default function PrivacyPage() {
  const navigate = useNavigate()
  const dispatch = useDispatch()
  const user = useSelector(selectUser)
  const [updateSettings, { isLoading: isSavingPrivacy }] = useUpdateSettingsMutation()
  const [deleteMe, { isLoading: isDeleting }] = useDeleteMeMutation()
  const [changePassword, { isLoading: isChangingPassword }] = useChangePasswordMutation()
  
  const [saveSuccess, setSaveSuccess] = useState(false)
  const [error, setError] = useState('')
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false)
  const [passwordSuccess, setPasswordSuccess] = useState('')
  const [passwordError, setPasswordError] = useState('')

  // Privacy settings
  const [privacy, setPrivacy] = useState({
    profileVisibility: user?.settings?.privacy?.profileVisibility || 'public',
    showActivityStatus: user?.settings?.privacy?.showActivityStatus ?? true,
    allowDietitianContact: user?.settings?.privacy?.allowDietitianContact ?? true,
    shareProgressWithDietitian: user?.settings?.privacy?.shareProgressWithDietitian ?? true,
  })

  // Password change form
  const [passwordForm, setPasswordForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  })

  // Update state when user data changes
  useEffect(() => {
    if (user?.settings?.privacy) {
      setPrivacy({
        profileVisibility: user.settings.privacy.profileVisibility || 'public',
        showActivityStatus: user.settings.privacy.showActivityStatus ?? true,
        allowDietitianContact: user.settings.privacy.allowDietitianContact ?? true,
        shareProgressWithDietitian: user.settings.privacy.shareProgressWithDietitian ?? true,
      })
    }
  }, [user])

  const handleTogglePrivacy = (key) => {
    setPrivacy(prev => ({ ...prev, [key]: !prev[key] }))
  }

  const handleSavePrivacy = async () => {
    try {
      setError('')
      const res = await updateSettings({ privacy }).unwrap()
      if (res.user) dispatch(updateUser(res.user))
      setSaveSuccess(true)
      setTimeout(() => setSaveSuccess(false), 3000)
    } catch (err) {
      console.error('Failed to update privacy settings:', err)
      setError(err?.data?.message || 'Failed to update privacy settings')
    }
  }

  const handlePasswordChange = async (e) => {
    e.preventDefault()
    setPasswordError('')
    setPasswordSuccess('')

    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      setPasswordError('New passwords do not match')
      return
    }

    if (passwordForm.newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters')
      return
    }

    try {
      await changePassword({
        currentPassword: passwordForm.currentPassword,
        newPassword: passwordForm.newPassword,
      }).unwrap()
      
      setPasswordSuccess('Password updated successfully!')
      setPasswordForm({ currentPassword: '', newPassword: '', confirmPassword: '' })
      setTimeout(() => setPasswordSuccess(''), 5000)
    } catch (err) {
      console.error('Failed to change password:', err)
      setPasswordError(err?.data?.message || 'Failed to change password')
    }
  }

  const handleLogout = () => {
    dispatch(logout())
  }

  const handleDeleteAccount = async () => {
    try {
      await deleteMe().unwrap()
      dispatch(logout())
      setShowDeleteConfirm(false)
      navigate('/login', { replace: true })
    } catch (err) {
      console.error('Failed to delete account:', err)
      setError('Failed to delete account. Please try again.')
    }
  }

  const privacyOptions = [
    {
      key: 'showActivityStatus',
      icon: Eye,
      label: 'Show Activity Status',
      description: 'Let others see when you were last active',
    },
    {
      key: 'allowDietitianContact',
      icon: UserCheck,
      label: 'Allow Dietitian Contact',
      description: 'Allow dietitians to send you consultation requests',
    },
    {
      key: 'shareProgressWithDietitian',
      icon: Share2,
      label: 'Share Progress with Dietitian',
      description: 'Allow your assigned dietitian to view your health progress',
    },
  ]

  return (
    <UserLayout>
      <div className="max-w-3xl mx-auto">
        {/* Page Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Privacy & Security</h1>
          <p className="text-sm text-muted-foreground">Manage your privacy settings and account security</p>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
            {error}
          </div>
        )}

        <div className="space-y-6">
          {/* Privacy Settings Section */}
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Shield className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold text-foreground">Privacy Settings</h2>
            </div>
            
            <div className="space-y-4">
              {/* Profile Visibility */}
              <div className="flex items-center justify-between py-2">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                    <Users className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="font-medium text-foreground">Profile Visibility</p>
                    <p className="text-sm text-muted-foreground">Control who can see your profile</p>
                  </div>
                </div>
                <select
                  value={privacy.profileVisibility}
                  onChange={(e) => setPrivacy(prev => ({ ...prev, profileVisibility: e.target.value }))}
                  className="h-10 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
                >
                  <option value="public">Public</option>
                  <option value="friends">Friends Only</option>
                  <option value="private">Private</option>
                </select>
              </div>

              {/* Toggle Privacy Options */}
              {privacyOptions.map((item) => {
                const Icon = item.icon
                return (
                  <div key={item.key} className="flex items-center justify-between py-2">
                    <div className="flex items-start gap-3">
                      <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center flex-shrink-0">
                        <Icon className="w-5 h-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium text-foreground">{item.label}</p>
                        <p className="text-sm text-muted-foreground">{item.description}</p>
                      </div>
                    </div>
                    <Toggle 
                      enabled={privacy[item.key]}
                      onChange={() => handleTogglePrivacy(item.key)}
                    />
                  </div>
                )
              })}
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={handleSavePrivacy}
                disabled={isSavingPrivacy}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {saveSuccess ? <Check className="w-4 h-4" /> : <Save className="w-4 h-4" />}
                {isSavingPrivacy ? 'Saving...' : saveSuccess ? 'Saved!' : 'Save Privacy Settings'}
              </button>
            </div>
          </div>

          {/* Password Change Section */}
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-2 mb-4">
              <Lock className="w-5 h-5 text-primary" />
              <h2 className="text-lg font-semibold text-foreground">Change Password</h2>
            </div>
            <p className="text-sm text-muted-foreground mb-6">
              Update your password to keep your account secure
            </p>

            {passwordSuccess && (
              <div className="mb-4 p-3 rounded-lg bg-green-500/10 text-green-600 text-sm flex items-center gap-2">
                <Check className="w-4 h-4" />
                {passwordSuccess}
              </div>
            )}

            {passwordError && (
              <div className="mb-4 p-3 rounded-lg bg-destructive/10 text-destructive text-sm">
                {passwordError}
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-4">
              <div className="space-y-2">
                <label className="text-sm font-medium text-foreground">Current Password</label>
                <input
                  type="password"
                  value={passwordForm.currentPassword}
                  onChange={(e) => setPasswordForm(prev => ({ ...prev, currentPassword: e.target.value }))}
                  placeholder="Enter current password"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                  required
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">New Password</label>
                  <input
                    type="password"
                    value={passwordForm.newPassword}
                    onChange={(e) => setPasswordForm(prev => ({ ...prev, newPassword: e.target.value }))}
                    placeholder="Enter new password"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                    required
                    minLength={6}
                  />
                </div>

                <div className="space-y-2">
                  <label className="text-sm font-medium text-foreground">Confirm New Password</label>
                  <input
                    type="password"
                    value={passwordForm.confirmPassword}
                    onChange={(e) => setPasswordForm(prev => ({ ...prev, confirmPassword: e.target.value }))}
                    placeholder="Confirm new password"
                    className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                    required
                    minLength={6}
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={isChangingPassword}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                <Lock className="w-4 h-4" />
                {isChangingPassword ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>

          {/* Account Actions Section */}
          <div className="rounded-xl border border-border bg-card p-6">
            <div className="flex items-center gap-2 mb-2">
              <AlertTriangle className="w-5 h-5 text-destructive" />
              <h2 className="text-lg font-semibold text-destructive">Danger Zone</h2>
            </div>
            <p className="text-sm text-muted-foreground mb-6">
              These actions are permanent and cannot be undone
            </p>

            <div className="space-y-3">
              {/* Logout */}
              <div className="flex items-center justify-between p-4 rounded-lg border border-border bg-muted/30">
                <div>
                  <p className="font-medium text-foreground">Sign Out</p>
                  <p className="text-sm text-muted-foreground">Sign out of your account on this device</p>
                </div>
                <button
                  onClick={handleLogout}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md border border-input bg-background text-foreground text-sm font-medium hover:bg-accent transition-colors"
                >
                  <LogOut className="w-4 h-4" />
                  Sign Out
                </button>
              </div>

              {/* Delete Account */}
              <div className="flex items-center justify-between p-4 rounded-lg border border-destructive/30 bg-destructive/5">
                <div>
                  <p className="font-medium text-foreground">Delete Account</p>
                  <p className="text-sm text-muted-foreground">Permanently delete your account and all data</p>
                </div>
                <button
                  onClick={() => setShowDeleteConfirm(true)}
                  disabled={isDeleting}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-destructive text-white text-sm font-medium hover:opacity-90 transition-opacity disabled:opacity-50"
                >
                  <Trash2 className="w-4 h-4" />
                  {isDeleting ? 'Deleting...' : 'Delete Account'}
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Delete Confirmation Modal */}
        <ConfirmationModal
          isOpen={showDeleteConfirm}
          onClose={() => setShowDeleteConfirm(false)}
          onConfirm={handleDeleteAccount}
          title="Delete Account"
          message="Are you sure you want to delete your account? This action cannot be undone. All your data including food logs, consultations, messages, and health goals will be permanently removed."
          confirmText="Delete Account"
          cancelText="Cancel"
          type="danger"
          confirmButtonStyle="destructive"
        />
      </div>
    </UserLayout>
  )
}
