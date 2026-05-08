import { useState } from 'react';
import {
  useGetAllDietitiansQuery,
  useApproveDietitianMutation
} from '../../services/adminApi';
import { cn } from '../../lib/utils';
import { Card, CardContent } from '../../components/ui/card';
import ConfirmationModal from '../../components/ConfirmationModal';
import {
  CheckCircle,
  XCircle,
  Award,
  Briefcase,
  GraduationCap,
  Clock,
  AlertCircle,
  UserCheck,
  Star,
} from 'lucide-react';
import { IconCurrencyRupeeNepalese } from '@tabler/icons-react';

const AdminDietitiansPage = () => {
  const [activeTab, setActiveTab] = useState('pending'); // 'pending' or 'approved'
  const [confirmationModal, setConfirmationModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    type: 'warning',
    confirmButtonStyle: 'primary',
    onConfirm: () => {},
  });
  
  const { data: allDietitians, isLoading, error, refetch } = useGetAllDietitiansQuery();
  const [approveDietitian] = useApproveDietitianMutation();

  const closeConfirmationModal = () => {
    setConfirmationModal((prev) => ({ ...prev, isOpen: false }));
  };

  const pendingDietitians = Array.isArray(allDietitians) 
    ? allDietitians.filter(d => !d.dietitianProfile?.isApproved) 
    : [];
  
  const approvedDietitians = Array.isArray(allDietitians) 
    ? allDietitians.filter(d => d.dietitianProfile?.isApproved) 
    : [];

  const handleApprove = async (dietitianId, approve, reason = '') => {
    try {
      await approveDietitian({ id: dietitianId, approve, reason }).unwrap();
      refetch();
    } catch (err) {
      alert('Error: ' + (err.data?.message || 'Something went wrong'));
    }
  };

  const handleReject = (dietitian) => {
    setConfirmationModal({
      isOpen: true,
      title: 'Reject Application',
      message: `Are you sure you want to reject ${dietitian.name}'s application? You will be asked to provide a rejection reason.`,
      confirmText: 'Continue',
      type: 'warning',
      confirmButtonStyle: 'destructive',
      onConfirm: () => {
        const reason = window.prompt('Please provide a reason for rejection:');
        if (reason) {
          handleApprove(dietitian._id, false, reason);
        }
      },
    });
  };

  const handleApproveClick = (dietitian) => {
    setConfirmationModal({
      isOpen: true,
      title: 'Approve Application',
      message: `Are you sure you want to approve ${dietitian.name} as a dietitian?`,
      confirmText: 'Approve',
      type: 'success',
      confirmButtonStyle: 'primary',
      onConfirm: () => handleApprove(dietitian._id, true),
    });
  };

  const handleRevokeClick = (dietitian) => {
    setConfirmationModal({
      isOpen: true,
      title: 'Revoke Approval',
      message: `Are you sure you want to revoke approval for ${dietitian.name}?`,
      confirmText: 'Revoke Approval',
      type: 'danger',
      confirmButtonStyle: 'destructive',
      onConfirm: () => handleApprove(dietitian._id, false),
    });
  };

  const displayedDietitians = activeTab === 'pending' ? pendingDietitians : approvedDietitians;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Loading dietitians...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Dietitian Management</h1>
        <p className="text-muted-foreground mt-1">Review pending applications and manage approved dietitians</p>
      </div>

      {/* Error State */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-xl">
          <AlertCircle className="w-5 h-5 text-destructive" />
          <p className="text-sm text-destructive">Error: {error.data?.message || 'Failed to load dietitians'}</p>
        </div>
      )}

      {/* Tabs */}
      <div className="flex items-center gap-2 border-b border-border">
        <button
          onClick={() => setActiveTab('pending')}
          className={cn(
            "px-4 py-3 text-sm font-medium border-b-2 transition-colors",
            activeTab === 'pending'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          Pending Approvals
          {pendingDietitians.length > 0 && (
            <span className="ml-2 px-2 py-0.5 bg-amber-100 text-amber-700 text-xs rounded-full font-semibold">
              {pendingDietitians.length}
            </span>
          )}
        </button>
        <button
          onClick={() => setActiveTab('approved')}
          className={cn(
            "px-4 py-3 text-sm font-medium border-b-2 transition-colors",
            activeTab === 'approved'
              ? 'border-primary text-primary'
              : 'border-transparent text-muted-foreground hover:text-foreground'
          )}
        >
          Approved Dietitians
          {approvedDietitians.length > 0 && (
            <span className="ml-2 px-2 py-0.5 bg-primary/10 text-primary text-xs rounded-full font-semibold">
              {approvedDietitians.length}
            </span>
          )}
        </button>
      </div>

      {/* Content */}
      {displayedDietitians.length === 0 ? (
        <Card className="border-border/50">
          <CardContent className="py-16 text-center">
            <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
              <Award className="w-8 h-8 text-primary" />
            </div>
            <h3 className="text-lg font-semibold text-foreground mb-2">
              {activeTab === 'pending' ? 'No Pending Approvals' : 'No Approved Dietitians'}
            </h3>
            <p className="text-muted-foreground">
              {activeTab === 'pending' 
                ? 'All dietitian applications have been reviewed' 
                : 'No dietitians have been approved yet'}
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          {/* Stats Bar - Only for pending */}
          {activeTab === 'pending' && pendingDietitians.length > 0 && (
            <div className="flex items-center gap-3 p-4 bg-amber-50 border border-amber-100 rounded-xl">
              <div className="p-2.5 bg-amber-500 rounded-lg">
                <Clock className="w-5 h-5 text-white" />
              </div>
              <div>
                <p className="text-sm font-medium text-foreground">
                  {pendingDietitians.length} pending application{pendingDietitians.length !== 1 ? 's' : ''} awaiting review
                </p>
                <p className="text-xs text-muted-foreground">Please review each application carefully</p>
              </div>
            </div>
          )}

          {/* Dietitians Table */}
          <Card className="border-border/50 overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px]">
                <thead>
                  <tr className="border-b border-border bg-secondary/30">
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">Dietitian</th>
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">Specializations</th>
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">Qualification</th>
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">Experience</th>
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">Fee</th>
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">
                      {activeTab === 'approved' ? 'Rating' : 'Applied'}
                    </th>
                    <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">Status</th>
                    <th className="text-right text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {displayedDietitians.map((dietitian) => (
                    <tr key={dietitian._id} className="hover:bg-secondary/20 transition-colors align-top">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-semibold text-base">
                            {dietitian.name?.charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-medium text-foreground">{dietitian.name}</p>
                            <p className="text-xs text-muted-foreground">{dietitian.email}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-1.5 max-w-[220px]">
                          {dietitian.dietitianProfile?.specializations?.length > 0 ? (
                            dietitian.dietitianProfile.specializations.slice(0, 3).map((spec, idx) => (
                              <span
                                key={idx}
                                className="px-2.5 py-1 bg-secondary text-secondary-foreground text-xs rounded-full"
                              >
                                {spec}
                              </span>
                            ))
                          ) : (
                            <span className="text-xs text-muted-foreground">-</span>
                          )}
                          {dietitian.dietitianProfile?.specializations?.length > 3 && (
                            <span className="px-2.5 py-1 bg-secondary text-secondary-foreground text-xs rounded-full">
                              +{dietitian.dietitianProfile.specializations.length - 3}
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-start gap-2 text-sm text-muted-foreground max-w-[220px]">
                          <GraduationCap className="w-4 h-4 mt-0.5 shrink-0" />
                          <span className="line-clamp-2">
                            {dietitian.dietitianProfile?.qualifications?.length > 0 
                              ? dietitian.dietitianProfile.qualifications.join(', ') 
                              : '-'}
                          </span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-sm text-muted-foreground">
                          <Briefcase className="w-4 h-4" />
                          <span>{dietitian.dietitianProfile?.experience ? `${dietitian.dietitianProfile.experience} years` : '-'}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {dietitian.dietitianProfile?.consultationFee > 0 ? (
                          <div className="flex items-center gap-1.5 text-sm">
                            <IconCurrencyRupeeNepalese className="w-4 h-4 text-primary" stroke={1.5} />
                            <span className="font-medium text-foreground">{dietitian.dietitianProfile.consultationFee.toFixed(2)}</span>
                          </div>
                        ) : (
                          <span className="text-sm text-muted-foreground">-</span>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        {activeTab === 'approved' ? (
                          <div className="flex items-center gap-1.5 text-sm">
                            <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
                            <span className="font-medium text-foreground">
                              {dietitian.dietitianProfile?.rating?.toFixed(1) || '0.0'}
                            </span>
                            <span className="text-xs text-muted-foreground">
                              ({dietitian.dietitianProfile?.totalReviews || 0})
                            </span>
                          </div>
                        ) : (
                          <div className="flex items-center gap-2 text-xs text-muted-foreground">
                            <Clock className="w-3.5 h-3.5" />
                            {new Date(dietitian.createdAt).toLocaleDateString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              year: 'numeric'
                            })}
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={cn(
                          'inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-full',
                          dietitian.dietitianProfile?.isApproved
                            ? 'bg-primary/10 text-primary'
                            : 'bg-amber-100 text-amber-700'
                        )}>
                          {dietitian.dietitianProfile?.isApproved ? 'Approved' : 'Pending'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center justify-end gap-2">
                          {activeTab === 'pending' ? (
                            <>
                              <button
                                onClick={() => handleApproveClick(dietitian)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-primary hover:bg-primary/10 rounded-lg transition-colors"
                              >
                                <CheckCircle className="w-3.5 h-3.5" />
                                Approve
                              </button>
                              <button
                                onClick={() => handleReject(dietitian)}
                                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                              >
                                <XCircle className="w-3.5 h-3.5" />
                                Reject
                              </button>
                            </>
                          ) : (
                            <button
                              onClick={() => handleRevokeClick(dietitian)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              Revoke Approval
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </>
      )}

      <ConfirmationModal
        isOpen={confirmationModal.isOpen}
        onClose={closeConfirmationModal}
        onConfirm={confirmationModal.onConfirm}
        title={confirmationModal.title}
        message={confirmationModal.message}
        confirmText={confirmationModal.confirmText}
        cancelText="Cancel"
        type={confirmationModal.type}
        confirmButtonStyle={confirmationModal.confirmButtonStyle}
      />
    </div>
  );
};

export default AdminDietitiansPage;
