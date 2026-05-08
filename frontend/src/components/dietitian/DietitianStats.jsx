import { Calendar, CheckCircle, AlertCircle, DollarSign, Star, TrendingUp, Users } from 'lucide-react'

export default function DietitianStats({ consultations = [], className = '' }) {
  // Calculate statistics from consultations
  const stats = {
    pending: consultations.filter(c => c.status === 'pending').length,
    confirmed: consultations.filter(c => c.status === 'confirmed').length,
    completed: consultations.filter(c => c.status === 'completed').length,
    cancelled: consultations.filter(c => c.status === 'cancelled').length,
    totalEarnings: consultations
      .filter(c => c.status === 'completed')
      .reduce((sum, c) => sum + (c.fee || 0), 0),
    avgRating: 4.8, // This would come from user profile in real app
    totalClients: new Set(consultations.map(c => c.user?._id)).size,
    thisMonthConsultations: consultations.filter(c => {
      const consultationDate = new Date(c.date)
      const now = new Date()
      return consultationDate.getMonth() === now.getMonth() && 
             consultationDate.getFullYear() === now.getFullYear()
    }).length
  }

  const statCards = [
    {
      title: 'Pending',
      value: stats.pending,
      icon: AlertCircle,
      iconColor: 'text-yellow-500',
      bgColor: 'bg-yellow-50',
      borderColor: 'border-yellow-200'
    },
    {
      title: 'Confirmed',
      value: stats.confirmed,
      icon: Calendar,
      iconColor: 'text-blue-500',
      bgColor: 'bg-blue-50',
      borderColor: 'border-blue-200'
    },
    {
      title: 'Completed',
      value: stats.completed,
      icon: CheckCircle,
      iconColor: 'text-green-500',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200'
    },
    {
      title: 'Total Earnings',
      value: `$${stats.totalEarnings.toLocaleString()}`,
      icon: DollarSign,
      iconColor: 'text-green-600',
      bgColor: 'bg-green-50',
      borderColor: 'border-green-200'
    },
    {
      title: 'Average Rating',
      value: stats.avgRating.toFixed(1),
      icon: Star,
      iconColor: 'text-yellow-600',
      bgColor: 'bg-yellow-50',
      borderColor: 'border-yellow-200'
    },
    {
      title: 'Total Clients',
      value: stats.totalClients,
      icon: Users,
      iconColor: 'text-purple-500',
      bgColor: 'bg-purple-50',
      borderColor: 'border-purple-200'
    },
    {
      title: 'This Month',
      value: stats.thisMonthConsultations,
      icon: TrendingUp,
      iconColor: 'text-indigo-500',
      bgColor: 'bg-indigo-50',
      borderColor: 'border-indigo-200'
    }
  ]

  return (
    <div className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 ${className}`}>
      {statCards.map((stat, index) => {
        const IconComponent = stat.icon
        return (
          <div
            key={index}
            className={`bg-card border border-border rounded-lg p-4 transition-all hover:shadow-sm ${stat.bgColor} ${stat.borderColor}`}
          >
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">
                  {stat.title}
                </p>
                <p className="text-2xl font-bold text-foreground">
                  {stat.value}
                </p>
              </div>
              <div className={`p-2 rounded-lg bg-white/50 ${stat.iconColor}`}>
                <IconComponent className="w-6 h-6" />
              </div>
            </div>
          </div>
        )
      })}
    </div>
  )
}