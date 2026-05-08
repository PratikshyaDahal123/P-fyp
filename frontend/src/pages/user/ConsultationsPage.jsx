import { useState } from 'react'
import { Search, Star, Calendar, MessageSquare, Phone } from 'lucide-react'
import UserLayout from '../../components/UserLayout'
import Navbar from '../../components/Navbar'
import UserSidebar from '../../components/UserSidebar'
import BookingModal from '../../components/BookingModal'
import ConsultationRoom from '../../components/ConsultationRoom'
import { useGetDietitiansQuery } from '../../services/dietitianApi'
import { useGetUserConsultationsQuery, useGetConsultationQuery } from '../../services/consultationApi'
import { IconCurrencyRupeeNepalese } from '@tabler/icons-react';

export default function ConsultationsPage() {
  const [tab, setTab] = useState('browse') // browse, upcoming, history
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedDietitian, setSelectedDietitian] = useState(null)
  const [activeConsultation, setActiveConsultation] = useState(null)
  const [sidebarOpen, setSidebarOpen] = useState(false)

  const { data: dietitiansData, isLoading: isDietitiansLoading, isError: isDietitiansError } = useGetDietitiansQuery({})
  const { data: consultationsData } = useGetUserConsultationsQuery({})

  const dietitians = (dietitiansData?.data || []).map((dietitian) => {
    const profile = dietitian?.dietitianProfile || {}
    const specializations = Array.isArray(profile.specializations) ? profile.specializations : []
    const availability = profile.availability

    return {
      id: dietitian?._id,
      name: dietitian?.name || 'Dietitian',
      specialty: specializations.join(', ') || 'General Nutrition',
      specializations: specializations,
      qualifications: profile.qualifications || '',
      experience: profile.experience || 0,
      bio: profile.bio || '',
      rating: profile.rating || 0,
      reviews: profile.totalReviews || 0,
      price: profile.consultationFee || 0,
      available: Boolean(availability),
      profilePicture: dietitian?.profilePicture?.url || null,
    }
  })

  const normalizedSearch = searchTerm.trim().toLowerCase()
  const filteredDietitians = dietitians.filter((dietitian) => {
    if (!normalizedSearch) return true
    return (
      dietitian.name.toLowerCase().includes(normalizedSearch) ||
      dietitian.specialty.toLowerCase().includes(normalizedSearch)
    )
  })

  const upcomingConsultations = consultationsData?.data?.filter(c => 
    c.status === 'confirmed' || c.status === 'pending'
  ) || []

  const bookedDietitianIds = new Set(
    upcomingConsultations
      .map((consultation) => consultation?.dietitian?._id)
      .filter(Boolean)
  )

  const historyConsultations = consultationsData?.data?.filter(c => 
    c.status === 'completed' || c.status === 'cancelled' || c.status === 'rejected'
  ) || []

  const upcomingCount = upcomingConsultations.length

  // If active consultation, show the chat room (full height without UserLayout padding)
  if (activeConsultation) {
    return (
      <div className="h-screen flex flex-col bg-background overflow-hidden">
        <Navbar />
        <div className="flex flex-1 overflow-hidden">
          <UserSidebar sidebarOpen={sidebarOpen} setSidebarOpen={setSidebarOpen} />
          <main className="flex-1 overflow-hidden">
            <ConsultationRoom
              consultation={activeConsultation}
              otherParticipant={activeConsultation.dietitian}
              onBack={() => setActiveConsultation(null)}
            />
          </main>
        </div>
      </div>
    )
  }

  return (
    <UserLayout>
      <div>
        {/* Page Header */}
        <div className="mb-6">
          <h1 className="text-2xl font-bold text-foreground">Consultations</h1>
          <p className="text-sm text-muted-foreground">Book with expert dietitians</p>
        </div>

        {/* Upcoming Consultations Banner */}
        {upcomingCount > 0 && tab === 'browse' && (
          <div className="mb-6 rounded-xl border border-primary/20 bg-primary/5 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                  <Calendar className="w-5 h-5 text-primary" />
                </div>
                <div>
                  <p className="font-semibold text-foreground">
                    You have {upcomingCount} upcoming consultation{upcomingCount > 1 ? 's' : ''}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    Click to view and manage your bookings
                  </p>
                </div>
              </div>
              <button
                onClick={() => setTab('upcoming')}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
              >
                View All
              </button>
            </div>
          </div>
        )}
        {/* Tabs */}
        <div className="flex gap-2 mb-6 p-1 bg-muted rounded-lg w-fit">
          {[
            { value: 'browse', label: 'Browse Dietitians' },
            { value: 'upcoming', label: 'Upcoming', count: upcomingCount },
            { value: 'history', label: 'History' },
          ].map((t) => (
            <button
              key={t.value}
              onClick={() => setTab(t.value)}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-all duration-150 relative ${
                tab === t.value
                  ? 'bg-background text-foreground shadow-sm'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {t.label}
              {t.count > 0 && (
                <span className="ml-2 inline-flex items-center justify-center w-5 h-5 text-xs font-bold text-white bg-primary rounded-full">
                  {t.count}
                </span>
              )}
            </button>
          ))}
        </div>

        {tab === 'browse' && (
          <>
            {/* Search */}
            <div className="relative mb-6">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search dietitians by name or specialty..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="flex h-10 w-full rounded-md border border-input bg-background pl-10 pr-3 py-2 text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-1 transition-colors"
              />
            </div>

            {/* Dietitians Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {isDietitiansLoading && (
                <div className="col-span-full rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
                  Loading dietitians...
                </div>
              )}

              {!isDietitiansLoading && isDietitiansError && (
                <div className="col-span-full rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
                  Could not load dietitians right now.
                </div>
              )}

              {!isDietitiansLoading && !isDietitiansError && filteredDietitians.length === 0 && (
                <div className="col-span-full rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground">
                  No dietitians found for your search.
                </div>
              )}

              {!isDietitiansLoading && !isDietitiansError && filteredDietitians.map((dietitian) => (
                <div
                  key={dietitian.id}
                  className="rounded-xl border border-border bg-card p-6 hover:shadow-md transition-all duration-200"
                >
                  {(() => {
                    const alreadyBooked = bookedDietitianIds.has(dietitian.id)

                    return (
                      <>
                  <div className="flex items-start gap-4 mb-4">
                    {/* Profile Picture */}
                    {dietitian.profilePicture ? (
                      <img
                        src={dietitian.profilePicture}
                        alt={dietitian.name}
                        className="w-16 h-16 rounded-full object-cover"
                      />
                    ) : (
                      <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                        <span className="text-2xl font-bold text-primary">
                          {dietitian.name.split(' ').map((n) => n[0]).join('')}
                        </span>
                      </div>
                    )}
                    <div className="flex-1">
                      <h3 className="text-lg font-semibold text-foreground mb-1">
                        Dr. {dietitian.name}
                      </h3>
                      {dietitian.qualifications && (
                        <p className="text-sm text-primary font-medium mb-1">{dietitian.qualifications}</p>
                      )}
                      <div className="flex items-center gap-2 flex-wrap">
                        <div className="flex items-center gap-1">
                          <Star className="w-4 h-4 text-yellow-500 fill-yellow-500" />
                          <span className="text-sm font-medium text-foreground">
                            {dietitian.rating.toFixed(1)}
                          </span>
                          <span className="text-sm text-muted-foreground">
                            ({dietitian.reviews} reviews)
                          </span>
                        </div>
                        {dietitian.experience > 0 && (
                          <>
                            <span className="text-muted-foreground">•</span>
                            <span className="text-sm text-muted-foreground">
                              {dietitian.experience} yrs exp
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Specializations */}
                  {dietitian.specializations.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-4">
                      {dietitian.specializations.slice(0, 4).map((spec, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 text-xs rounded-full bg-primary/10 text-primary font-medium"
                        >
                          {spec}
                        </span>
                      ))}
                      {dietitian.specializations.length > 4 && (
                        <span className="px-2 py-0.5 text-xs rounded-full bg-muted text-muted-foreground">
                          +{dietitian.specializations.length - 4} more
                        </span>
                      )}
                    </div>
                  )}

                  {/* Bio preview */}
                  {dietitian.bio && (
                    <p className="text-sm text-muted-foreground mb-4 line-clamp-2">
                      {dietitian.bio}
                    </p>
                  )}

                  <div className="flex items-center justify-between pt-4 border-t border-border">
                    <div>
                      <p className="text-2xl font-bold text-foreground flex items-center gap-1">
                        <IconCurrencyRupeeNepalese stroke={2} className="w-6 h-6" />
                        {dietitian.price}
                      </p>
                      <p className="text-xs text-muted-foreground">per session</p>
                    </div>
                    <button
                      onClick={() => setSelectedDietitian(dietitian)}
                      disabled={!dietitian.available || alreadyBooked}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-md text-sm font-medium transition-opacity disabled:cursor-not-allowed ${
                        alreadyBooked
                          ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400'
                          : 'bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50'
                      }`}
                    >
                      <Calendar className="w-4 h-4" />
                      {alreadyBooked ? 'Booked' : (dietitian.available ? 'Book Now' : 'Unavailable')}
                    </button>
                  </div>
                      </>
                    )
                  })()}
                </div>
              ))}
            </div>
          </>
        )}

        {tab === 'upcoming' && (
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4">Upcoming Consultations</h2>
            {upcomingConsultations.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="text-sm">No upcoming consultations</p>
              </div>
            ) : (
              <div className="space-y-3">
                {upcomingConsultations.map((consult) => {
                  const dietitianName = consult.dietitian?.name || 'Dietitian'
                  const consultDate = new Date(consult.date).toLocaleDateString('en-US', {
                    weekday: 'short',
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                  })
                  const statusColor = consult.status === 'confirmed' ? 'text-green-600' : 'text-yellow-600'
                  const statusBg = consult.status === 'confirmed' ? 'bg-green-50' : 'bg-yellow-50'
                  const typeIcon = consult.type === 'phone' ? Phone : MessageSquare
                  const TypeIcon = typeIcon
                  
                  return (
                    <div
                      key={consult._id}
                      className="flex items-center justify-between p-4 rounded-lg border border-border bg-muted/50 hover:bg-muted/70 transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center">
                          <TypeIcon className="w-6 h-6 text-primary" />
                        </div>
                        <div>
                          <p className="font-medium text-foreground">{dietitianName}</p>
                          <p className="text-sm text-muted-foreground">
                            {consultDate} • {consult.startTime} - {consult.endTime}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`text-xs px-2 py-0.5 rounded-full ${statusBg} ${statusColor} font-medium`}>
                              {consult.status.charAt(0).toUpperCase() + consult.status.slice(1)}
                            </span>
                            <span className="text-xs text-muted-foreground capitalize">
                              {consult.type === 'phone' ? 'Voice Call' : consult.type}
                            </span>
                          </div>
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {consult.status === 'confirmed' && (
                          <button 
                            onClick={() => setActiveConsultation(consult)}
                            className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
                          >
                            <MessageSquare className="w-4 h-4" />
                            Start Session
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'history' && (
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="text-lg font-semibold text-foreground mb-4">Consultation History</h2>
            {historyConsultations.length === 0 ? (
              <div className="text-center py-12 text-muted-foreground">
                <Calendar className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p className="text-sm">No past consultations</p>
              </div>
            ) : (
              <div className="space-y-3">
                {historyConsultations.map((consult) => {
                  const dietitianName = consult.dietitian?.name || 'Dietitian'
                  const consultDate = new Date(consult.date).toLocaleDateString('en-US', {
                    weekday: 'short',
                    year: 'numeric',
                    month: 'short',
                    day: 'numeric'
                  })
                  
                  // Status styling
                  let statusColor = 'text-gray-600'
                  let statusBg = 'bg-gray-50'
                  if (consult.status === 'completed') {
                    statusColor = 'text-green-600'
                    statusBg = 'bg-green-50'
                  } else if (consult.status === 'cancelled') {
                    statusColor = 'text-red-600'
                    statusBg = 'bg-red-50'
                  } else if (consult.status === 'rejected') {
                    statusColor = 'text-orange-600'
                    statusBg = 'bg-orange-50'
                  }
                  
                  return (
                    <div
                      key={consult._id}
                      className="flex items-center justify-between p-4 rounded-lg border border-border bg-muted/30"
                    >
                      <div className="flex items-center gap-3 flex-1">
                        <div className="w-12 h-12 rounded-full bg-muted flex items-center justify-center">
                          <Calendar className="w-6 h-6 text-muted-foreground" />
                        </div>
                        <div className="flex-1">
                          <p className="font-medium text-foreground">{dietitianName}</p>
                          <p className="text-sm text-muted-foreground">
                            {consultDate} • {consult.startTime} - {consult.endTime}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            <span className={`text-xs px-2 py-0.5 rounded-full ${statusBg} ${statusColor} font-medium`}>
                              {consult.status.charAt(0).toUpperCase() + consult.status.slice(1)}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              {consult.type}
                            </span>
                            {consult.fee && (
                              <span className="text-xs text-muted-foreground">
                                • NPR {consult.fee}
                              </span>
                            )}
                          </div>
                          {consult.reason && (
                            <p className="text-xs text-muted-foreground mt-1 line-clamp-1">
                              {consult.reason}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        {consult.status === 'completed' && !consult.review && (
                          <button className="inline-flex items-center gap-2 px-3 py-1.5 rounded-md border border-primary text-primary text-sm font-medium hover:bg-primary/10 transition-colors">
                            <Star className="w-4 h-4" />
                            Rate
                          </button>
                        )}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}

        {/* Booking Modal */}
        {selectedDietitian && (
          <BookingModal
            dietitian={selectedDietitian}
            onClose={() => setSelectedDietitian(null)}
          />
        )}
      </div>
    </UserLayout>
  )
}
