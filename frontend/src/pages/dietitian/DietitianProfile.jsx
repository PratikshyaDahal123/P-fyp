import { useState, useRef } from 'react'
import { useSelector, useDispatch } from 'react-redux'
import { selectUser, updateUser } from '../../store/authSlice'
import { useUpdateDietitianProfileMutation } from '../../services/dietitianApi'
import { useUploadProfilePictureMutation } from '../../services/authApi'
import { 
  User, Star, Save, Plus, X, Edit, Camera, 
  CheckCircle, Mail, Phone, MapPin, Calendar, Award
} from 'lucide-react'
import { IconCurrencyRupeeNepalese } from '@tabler/icons-react'
import { Link } from 'react-router-dom'
import DietitianSidebar from '../../components/dietitian/DietitianSidebar'
import DietitianNavbar from '../../components/dietitian/DietitianNavbar'

export default function DietitianProfile() {
  const user = useSelector(selectUser)
  const dispatch = useDispatch()
  const [updateProfile, { isLoading }] = useUpdateDietitianProfileMutation()
  const [uploadProfilePicture, { isLoading: isUploadingPhoto }] = useUploadProfilePictureMutation()
  const fileInputRef = useRef(null)
  
  const [isEditMode, setIsEditMode] = useState(false)
  const [photoFile, setPhotoFile] = useState(null)
  const [photoPreview, setPhotoPreview] = useState(null)
  
  const [form, setForm] = useState({
    specializations: user?.dietitianProfile?.specializations || [],
    qualifications: Array.isArray(user?.dietitianProfile?.qualifications)
      ? user.dietitianProfile.qualifications.join(', ')
      : (user?.dietitianProfile?.qualifications || ''),
    bio: user?.dietitianProfile?.bio || '',
    experience: user?.dietitianProfile?.experience || '',
    consultationFee: user?.dietitianProfile?.consultationFee || '',
    availability: user?.dietitianProfile?.availability || []
  })
  
  const [newSpecialization, setNewSpecialization] = useState('')
  const [showToast, setShowToast] = useState(false)
  const [toastMessage, setToastMessage] = useState('')
  const [toastType, setToastType] = useState('success') // 'success' or 'error'

  const showNotification = (message, type = 'success') => {
    setToastMessage(message)
    setToastType(type)
    setShowToast(true)
    setTimeout(() => setShowToast(false), 3000)
  }

  const handleInputChange = (e) => {
    setForm(prev => ({
      ...prev,
      [e.target.name]: e.target.value
    }))
  }

  const handlePhotoChange = (e) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.size > 5 * 1024 * 1024) {
        showNotification('Image size should be less than 5MB', 'error')
        return
      }
      
      const reader = new FileReader()
      reader.onloadend = () => {
        setPhotoPreview(reader.result)
      }
      reader.readAsDataURL(file)
      setPhotoFile(file)
    }
  }

  const addSpecialization = () => {
    if (newSpecialization.trim() && !form.specializations.includes(newSpecialization.trim())) {
      setForm(prev => ({
        ...prev,
        specializations: [...prev.specializations, newSpecialization.trim()]
      }))
      setNewSpecialization('')
    }
  }

  const removeSpecialization = (index) => {
    setForm(prev => ({
      ...prev,
      specializations: prev.specializations.filter((_, i) => i !== index)
    }))
  }

  const handleSubmit = async (e) => {
    e.preventDefault()

    try {
      // Upload profile photo first if changed
      if (photoFile) {
        try {
          const formData = new FormData()
          formData.append('image', photoFile)

          const photoResult = await uploadProfilePicture(formData).unwrap()

          // Update Redux store with new photo
          if (photoResult.user) {
            dispatch(updateUser(photoResult.user))
          }
        } catch (photoErr) {
          console.error('Photo upload failed:', photoErr)
          showNotification('Photo upload failed. Saving profile details without photo.', 'error')
        }
      }

      // Update profile data
      const qualificationList = String(form.qualifications || '')
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean)

      const profileData = {
        ...form,
        qualifications: qualificationList,
        consultationFee: parseFloat(form.consultationFee) || 0,
        experience: parseInt(form.experience) || 0
      }
      
      const result = await updateProfile(profileData).unwrap()
      
      // Update Redux store with new user data
      if (result.data) {
        dispatch(updateUser(result.data))
      }
      
      showNotification('Profile updated successfully!')
      setIsEditMode(false)
      setPhotoFile(null)
      setPhotoPreview(null)
      
    } catch (err) {
      showNotification(err?.data?.message || 'Failed to update profile', 'error')
    }
  }

  const handleCancel = () => {
    // Reset form to original user data
    setForm({
      specializations: user?.dietitianProfile?.specializations || [],
      qualifications: Array.isArray(user?.dietitianProfile?.qualifications)
        ? user.dietitianProfile.qualifications.join(', ')
        : (user?.dietitianProfile?.qualifications || ''),
      bio: user?.dietitianProfile?.bio || '',
      experience: user?.dietitianProfile?.experience || '',
      consultationFee: user?.dietitianProfile?.consultationFee || '',
      availability: user?.dietitianProfile?.availability || []
    })
    setPhotoPreview(null)
    setIsEditMode(false)
  }

  return (
    <div className="min-h-screen bg-background">
      <DietitianNavbar />
      
      {/* Toast Notification */}
      {showToast && (
        <div className="fixed top-20 right-4 z-50 animate-in slide-in-from-top-2">
          <div className={`flex items-center gap-2 px-4 py-3 rounded-lg shadow-lg ${
            toastType === 'success' 
              ? 'bg-green-500 text-white' 
              : 'bg-red-500 text-white'
          }`}>
            {toastType === 'success' && <CheckCircle className="w-5 h-5" />}
            {toastType === 'error' && <X className="w-5 h-5" />}
            <span className="font-medium">{toastMessage}</span>
          </div>
        </div>
      )}
      
      <div className="flex">
        <DietitianSidebar />
        <main className="flex-1 ml-64 p-8">
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center gap-2 text-sm text-muted-foreground mb-2">
              <Link to="/dietitian/dashboard" className="hover:underline">Dashboard</Link>
              <span>/</span>
              <span>Profile</span>
            </div>
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-foreground mb-2">Professional Profile</h1>
                <p className="text-muted-foreground">
                  {isEditMode 
                    ? 'Update your professional information' 
                    : 'View your professional information'}
                </p>
              </div>
              {!isEditMode && (
                <button
                  onClick={() => setIsEditMode(true)}
                  className="flex items-center gap-2 bg-primary text-primary-foreground px-4 py-2 rounded-md hover:opacity-90 transition-opacity"
                >
                  <Edit className="w-4 h-4" />
                  Edit Profile
                </button>
              )}
            </div>
          </div>

          {/* Profile Photo Section */}
          <div className="bg-card border border-border rounded-lg p-6 mb-6">
            <div className="flex items-center gap-6">
              <div className="relative">
                <div className="w-24 h-24 rounded-full bg-primary/15 flex items-center justify-center border-2 border-primary/20 overflow-hidden">
                  {photoPreview ? (
                    <img 
                      src={photoPreview} 
                      alt="Profile Preview" 
                      className="w-full h-full object-cover"
                    />
                  ) : user?.profilePicture?.url ? (
                    <img 
                      src={user.profilePicture.url} 
                      alt="Profile" 
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-3xl font-bold text-primary">
                      {user?.name?.charAt(0)?.toUpperCase() || 'D'}
                    </span>
                  )}
                </div>
                {isEditMode && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="absolute bottom-0 right-0 bg-primary text-primary-foreground p-2 rounded-full hover:opacity-90 transition-opacity"
                  >
                    <Camera className="w-4 h-4" />
                  </button>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoChange}
                  className="hidden"
                />
              </div>
              <div>
                <h2 className="text-xl font-semibold text-foreground">Dr. {user?.name}</h2>
                <p className="text-sm text-muted-foreground">{user?.email}</p>
                <div className="flex items-center gap-2 mt-2">
                  <div className={`w-2 h-2 rounded-full ${user?.dietitianProfile?.isApproved ? 'bg-green-500' : 'bg-yellow-500'}`} />
                  <span className="text-sm text-foreground">
                    {user?.dietitianProfile?.isApproved ? 'Approved' : 'Pending Approval'}
                  </span>
                  {user?.dietitianProfile?.rating > 0 && (
                    <>
                      <span className="text-sm text-muted-foreground">•</span>
                      <Star className="w-4 h-4 text-yellow-500 fill-current" />
                      <span className="text-sm text-foreground">
                        {user.dietitianProfile.rating.toFixed(1)} ({user.dietitianProfile.totalReviews || 0} reviews)
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Profile Information */}
          <div className="bg-card border border-border rounded-lg">
            <div className="p-6 border-b border-border">
              <h2 className="text-xl font-semibold text-foreground flex items-center gap-2">
                <User className="w-5 h-5" />
                Professional Information
              </h2>
            </div>

            {isEditMode ? (
              // EDIT MODE
              <form onSubmit={handleSubmit} className="p-6 space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <label htmlFor="qualifications" className="text-sm font-medium text-foreground">
                  Qualifications *
                </label>
                <input
                  id="qualifications"
                  name="qualifications"
                  type="text"
                  value={form.qualifications}
                  onChange={handleInputChange}
                  placeholder="e.g., MSc Nutrition, RD, PhD"
                  required
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="experience" className="text-sm font-medium text-foreground">
                  Years of Experience *
                </label>
                <input
                  id="experience"
                  name="experience"
                  type="number"
                  min="0"
                  value={form.experience}
                  onChange={handleInputChange}
                  placeholder="e.g., 5"
                  required
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                />
              </div>
            </div>

            {/* Bio */}
            <div className="space-y-2">
              <label htmlFor="bio" className="text-sm font-medium text-foreground">
                Professional Bio *
              </label>
              <textarea
                id="bio"
                name="bio"
                value={form.bio}
                onChange={handleInputChange}
                placeholder="Tell clients about your approach, philosophy, and expertise..."
                rows={4}
                required
                className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
              />
            </div>

            {/* Specializations */}
            <div className="space-y-2">
              <label className="text-sm font-medium text-foreground">
                Specializations
              </label>
              <div className="flex gap-2 mb-2">
                <input
                  type="text"
                  value={newSpecialization}
                  onChange={(e) => setNewSpecialization(e.target.value)}
                  placeholder="Add a specialization"
                  className="flex-1 h-10 rounded-md border border-input bg-background px-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                  onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addSpecialization())}
                />
                <button
                  type="button"
                  onClick={addSpecialization}
                  className="px-3 py-2 bg-primary text-primary-foreground rounded-md hover:opacity-90 transition-opacity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {form.specializations.map((spec, index) => (
                  <span
                    key={index}
                    className="flex items-center gap-1 bg-secondary text-secondary-foreground px-2 py-1 rounded-md text-sm"
                  >
                    {spec}
                    <button
                      type="button"
                      onClick={() => removeSpecialization(index)}
                      className="text-secondary-foreground hover:text-destructive"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </span>
                ))}
              </div>
            </div>

            {/* Consultation Fee */}
            <div className="space-y-2">
              <label htmlFor="consultationFee" className="text-sm font-medium text-foreground">
                Consultation Fee (NPR) *
              </label>
              <div className="relative">
                <IconCurrencyRupeeNepalese className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" stroke={1.5} />
                <input
                  id="consultationFee"
                  name="consultationFee"
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.consultationFee}
                  onChange={handleInputChange}
                  placeholder="e.g., 75.00"
                  required
                  className="flex h-10 w-full rounded-md border border-input bg-background pl-10 pr-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1"
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex justify-end gap-3">
              <button
                type="button"
                onClick={handleCancel}
                disabled={isLoading}
                className="px-6 py-2 border border-border text-foreground rounded-md hover:bg-muted transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isLoading || isUploadingPhoto}
                className="flex items-center gap-2 bg-primary text-primary-foreground px-6 py-2 rounded-md hover:opacity-90 transition-opacity disabled:opacity-50"
              >
                {isLoading || isUploadingPhoto ? (
                  <>
                    <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                    {isUploadingPhoto ? 'Uploading Photo...' : 'Saving...'}
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Changes
                  </>
                )}
              </button>
            </div>
          </form>
            ) : (
              // VIEW MODE
              <div className="p-6 space-y-6">
                {/* Basic Info */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-2">
                      <Award className="w-4 h-4" />
                      Qualifications
                    </label>
                    <p className="text-foreground">{form.qualifications || 'Not specified'}</p>
                  </div>

                  <div>
                    <label className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-2">
                      <Calendar className="w-4 h-4" />
                      Years of Experience
                    </label>
                    <p className="text-foreground">{form.experience ? `${form.experience} years` : 'Not specified'}</p>
                  </div>
                </div>

                {/* Bio */}
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-2 block">
                    Professional Bio
                  </label>
                  <p className="text-foreground whitespace-pre-wrap">{form.bio || 'No bio added yet'}</p>
                </div>

                {/* Specializations */}
                <div>
                  <label className="text-sm font-medium text-muted-foreground mb-2 block">
                    Specializations
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {form.specializations.length > 0 ? (
                      form.specializations.map((spec, index) => (
                        <span
                          key={index}
                          className="bg-primary/10 text-primary px-3 py-1 rounded-full text-sm"
                        >
                          {spec}
                        </span>
                      ))
                    ) : (
                      <p className="text-muted-foreground text-sm">No specializations added</p>
                    )}
                  </div>
                </div>

                {/* Consultation Fee */}
                <div>
                  <label className="text-sm font-medium text-muted-foreground flex items-center gap-2 mb-2">
                    <IconCurrencyRupeeNepalese className="w-4 h-4" stroke={1.5} />
                    Consultation Fee
                  </label>
                  <p className="text-foreground text-2xl font-semibold">
                    Rs. {form.consultationFee ? parseFloat(form.consultationFee).toFixed(2) : '0.00'}
                  </p>
                </div>

                {/* Stats */}
                {user?.dietitianProfile?.rating > 0 && (
                  <div className="bg-muted rounded-lg p-4">
                    <h3 className="font-medium text-foreground mb-3">Statistics</h3>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-sm text-muted-foreground">Average Rating</p>
                        <div className="flex items-center gap-2 mt-1">
                          <Star className="w-5 h-5 text-yellow-500 fill-current" />
                          <span className="text-xl font-semibold text-foreground">
                            {user.dietitianProfile.rating.toFixed(1)}
                          </span>
                        </div>
                      </div>
                      <div>
                        <p className="text-sm text-muted-foreground">Total Reviews</p>
                        <p className="text-xl font-semibold text-foreground mt-1">
                          {user.dietitianProfile.totalReviews || 0}
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  )
}