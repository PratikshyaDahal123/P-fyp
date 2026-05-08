import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useGetAllConsultationsQuery } from '../../services/adminApi';
import { cn } from '../../lib/utils';
import { Card, CardContent } from '../../components/ui/card';
import {
  Calendar,
  Clock,
  User,
  UserCheck,
  Filter,
  AlertCircle,
  Star,
  MessageSquare,
} from 'lucide-react';

const AdminConsultationsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  
  const [statusFilter, setStatusFilter] = useState(searchParams.get('status') || 'all');
  const [dateFilter, setDateFilter] = useState(searchParams.get('date') || '');

  const { data: consultations, isLoading, error } = useGetAllConsultationsQuery({
    status: statusFilter !== 'all' ? statusFilter : undefined,
    date: dateFilter || undefined
  });

  const handleFilter = () => {
    const params = {};
    if (statusFilter !== 'all') params.status = statusFilter;
    if (dateFilter) params.date = dateFilter;
    setSearchParams(params);
  };

  const getStatusStyles = (status) => {
    switch (status) {
      case 'confirmed':
        return 'bg-blue-100 text-blue-700';
      case 'completed':
        return 'bg-primary/10 text-primary';
      case 'cancelled':
        return 'bg-destructive/10 text-destructive';
      case 'pending':
        return 'bg-amber-100 text-amber-700';
      default:
        return 'bg-secondary text-secondary-foreground';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Loading consultations...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Consultations</h1>
        <p className="text-muted-foreground mt-1">View and manage all consultation bookings</p>
      </div>

      {/* Filters */}
      <Card className="border-border/50">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Status</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-4 py-2.5 text-sm bg-secondary border-0 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="all">All Status</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
            <div className="flex-1">
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">Date</label>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="w-full px-4 py-2.5 text-sm bg-secondary border-0 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>
            <div className="flex items-end">
              <button
                onClick={handleFilter}
                className="w-full sm:w-auto px-5 py-2.5 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors flex items-center justify-center gap-2"
              >
                <Filter className="w-4 h-4" />
                Apply Filters
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Error State */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-xl">
          <AlertCircle className="w-5 h-5 text-destructive" />
          <p className="text-sm text-destructive">Error: {error.data?.message || 'Failed to load consultations'}</p>
        </div>
      )}

      {/* Empty State */}
      {(!Array.isArray(consultations) || consultations.length === 0) ? (
        <Card className="border-border/50">
          <CardContent className="py-16 text-center">
            <div className="w-16 h-16 bg-secondary rounded-full flex items-center justify-center mx-auto mb-4">
              <Calendar className="w-8 h-8 text-muted-foreground" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">No Consultations Found</h3>
            <p className="text-muted-foreground">No consultations match the selected filters</p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Consultations List */}
          <div className="space-y-4">
            {Array.isArray(consultations) && consultations.map((consultation) => (
              <Card key={consultation._id} className="border-border/50 overflow-hidden">
                <CardContent className="p-5">
                  {/* Header */}
                  <div className="flex flex-wrap items-center gap-3 mb-4">
                    <span className={cn(
                      "px-3 py-1 text-xs font-medium rounded-full",
                      getStatusStyles(consultation.status)
                    )}>
                      {consultation.status.charAt(0).toUpperCase() + consultation.status.slice(1)}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      ID: {consultation._id.slice(-8)}
                    </span>
                  </div>

                  {/* Content Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {/* Patient */}
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-blue-100 rounded-xl">
                        <User className="w-4 h-4 text-blue-600" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">Patient</p>
                        <p className="text-sm font-medium text-foreground truncate">
                          {consultation.user?.name || 'N/A'}
                        </p>
                      </div>
                    </div>

                    {/* Dietitian */}
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-primary/10 rounded-xl">
                        <UserCheck className="w-4 h-4 text-primary" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs text-muted-foreground">Dietitian</p>
                        <p className="text-sm font-medium text-foreground truncate">
                          {consultation.dietitian?.name || 'N/A'}
                        </p>
                      </div>
                    </div>

                    {/* Date */}
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-violet-100 rounded-xl">
                        <Calendar className="w-4 h-4 text-violet-600" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Date</p>
                        <p className="text-sm font-medium text-foreground">
                          {new Date(consultation.date).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric'
                          })}
                        </p>
                      </div>
                    </div>

                    {/* Time */}
                    <div className="flex items-center gap-3">
                      <div className="p-2.5 bg-amber-100 rounded-xl">
                        <Clock className="w-4 h-4 text-amber-600" />
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Time</p>
                        <p className="text-sm font-medium text-foreground">
                          {consultation.startTime ? `${consultation.startTime} - ${consultation.endTime}` : 'N/A'}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Notes */}
                  {consultation.notes && (
                    <div className="mt-4 p-4 bg-secondary/50 rounded-xl">
                      <div className="flex items-center gap-2 text-xs font-medium text-muted-foreground mb-1">
                        <MessageSquare className="w-3.5 h-3.5" />
                        Notes
                      </div>
                      <p className="text-sm text-foreground">{consultation.notes}</p>
                    </div>
                  )}

                  {/* Review */}
                  {consultation.review && (
                    <div className="mt-4 p-4 bg-blue-50 rounded-xl border border-blue-100">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-blue-700">Review</span>
                        <div className="flex items-center gap-1">
                          {[...Array(5)].map((_, i) => (
                            <Star
                              key={i}
                              className={cn(
                                "w-3.5 h-3.5",
                                i < consultation.review.rating
                                  ? 'text-amber-400 fill-amber-400'
                                  : 'text-muted-foreground/30'
                              )}
                            />
                          ))}
                          <span className="text-xs text-muted-foreground ml-1">
                            {consultation.review.rating}/5
                          </span>
                        </div>
                      </div>
                      {consultation.review.comment && (
                        <p className="text-sm text-foreground">"{consultation.review.comment}"</p>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Results Count */}
          <p className="text-sm text-muted-foreground text-center">
            Showing {Array.isArray(consultations) ? consultations.length : 0} consultation{consultations?.length !== 1 ? 's' : ''}
          </p>
        </>
      )}
    </div>
  );
};

export default AdminConsultationsPage;
