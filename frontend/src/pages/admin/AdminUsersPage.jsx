import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  useGetUsersQuery,
  useDeleteUserMutation,
  useSetUserStatusMutation,
  useSetUserRoleMutation,
} from '../../services/adminApi';
import { cn } from '../../lib/utils';
import { Card, CardContent } from '../../components/ui/card';
import {
  Search,
  Trash2,
  UserX,
  UserCheck,
  AlertCircle,
  Users,
} from 'lucide-react';
import ConfirmationModal from '../../components/ConfirmationModal';

const AdminUsersPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [confirmationModal, setConfirmationModal] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Confirm',
    type: 'warning',
    confirmButtonStyle: 'primary',
    onConfirm: () => {},
  });
  
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [roleFilter, setRoleFilter] = useState(searchParams.get('role') || 'all');
  const [statusFilter, setStatusFilter] = useState(searchParams.get('isActive') || 'all');

  const { data: users, isLoading, error, refetch } = useGetUsersQuery({
    search: searchTerm,
    role: roleFilter !== 'all' ? roleFilter : undefined,
    isActive: statusFilter !== 'all' ? statusFilter : undefined
  });

  const [deleteUser] = useDeleteUserMutation();
  const [setUserStatus] = useSetUserStatusMutation();
  const [setUserRole] = useSetUserRoleMutation();

  const closeConfirmationModal = () => {
    setConfirmationModal((prev) => ({ ...prev, isOpen: false }));
  };

  const handleSearch = () => {
    const params = {};
    if (searchTerm) params.search = searchTerm;
    if (roleFilter !== 'all') params.role = roleFilter;
    if (statusFilter !== 'all') params.isActive = statusFilter;
    setSearchParams(params);
  };

  const handleDeleteUser = async (userId) => {
    setConfirmationModal({
      isOpen: true,
      title: 'Delete User',
      message: 'Are you sure you want to delete this user? This action cannot be undone.',
      confirmText: 'Delete User',
      type: 'danger',
      confirmButtonStyle: 'destructive',
      onConfirm: async () => {
        try {
          await deleteUser(userId).unwrap();
          refetch();
        } catch (err) {
          alert('Error deleting user: ' + (err.data?.message || 'Something went wrong'));
        }
      },
    });
  };

  const handleToggleStatus = async (userId, currentStatus) => {
    const isActivating = !currentStatus;
    setConfirmationModal({
      isOpen: true,
      title: isActivating ? 'Activate User' : 'Deactivate User',
      message: isActivating
        ? 'Are you sure you want to activate this user? They will regain access to the platform.'
        : 'Are you sure you want to deactivate this user? They will not be able to access the platform.',
      confirmText: isActivating ? 'Activate' : 'Deactivate',
      type: isActivating ? 'info' : 'warning',
      confirmButtonStyle: isActivating ? 'primary' : 'destructive',
      onConfirm: async () => {
        try {
          await setUserStatus({ id: userId, isActive: !currentStatus }).unwrap();
          refetch();
        } catch (err) {
          alert('Error updating user status: ' + (err.data?.message || 'Something went wrong'));
        }
      },
    });
  };

  const handleChangeRole = async (userId, newRole) => {
    if (window.confirm(`Are you sure you want to change this user's role to ${newRole}?`)) {
      try {
        await setUserRole({ id: userId, role: newRole }).unwrap();
        refetch();
      } catch (err) {
        alert('Error changing user role: ' + (err.data?.message || 'Something went wrong'));
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Loading users...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">User Management</h1>
        <p className="text-muted-foreground mt-1">Manage all users, dietitians, and admins on the platform</p>
      </div>

      {/* Filters */}
      <Card className="border-border/50">
        <CardContent className="p-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleSearch()}
                  className="w-full pl-10 pr-4 py-2.5 text-sm bg-secondary border-0 rounded-lg placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/20 transition-all"
                />
              </div>
            </div>
            <div className="flex gap-2">
              <select
                value={roleFilter}
                onChange={(e) => setRoleFilter(e.target.value)}
                className="px-4 py-2.5 text-sm bg-secondary border-0 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="all">All Roles</option>
                <option value="user">Users</option>
                <option value="dietitian">Dietitians</option>
                <option value="admin">Admins</option>
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-4 py-2.5 text-sm bg-secondary border-0 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
              >
                <option value="all">All Status</option>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
              <button
                onClick={handleSearch}
                className="px-5 py-2.5 bg-primary text-primary-foreground text-sm font-medium rounded-lg hover:bg-primary/90 transition-colors"
              >
                Apply
              </button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Error State */}
      {error && (
        <div className="flex items-center gap-3 p-4 bg-destructive/10 border border-destructive/20 rounded-xl">
          <AlertCircle className="w-5 h-5 text-destructive" />
          <p className="text-sm text-destructive">Error: {error.data?.message || 'Failed to load users'}</p>
        </div>
      )}

      {/* Users Table */}
      <Card className="border-border/50 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-border">
                <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">User</th>
                <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">Email</th>
                <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">Role</th>
                <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">Status</th>
                <th className="text-left text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">Joined</th>
                <th className="text-right text-xs font-medium text-muted-foreground uppercase tracking-wider px-6 py-4">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {Array.isArray(users) && users.map((user) => (
                <tr key={user._id} className="hover:bg-secondary/30 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-full bg-primary flex items-center justify-center text-primary-foreground font-medium text-sm">
                        {user.name?.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm font-medium text-foreground">{user.name}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-muted-foreground">{user.email}</span>
                  </td>
                  <td className="px-6 py-4">
                    <select
                      value={user.role}
                      onChange={(e) => handleChangeRole(user._id, e.target.value)}
                      className="text-xs font-medium px-3 py-1.5 bg-secondary border-0 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                    >
                      <option value="user">User</option>
                      <option value="dietitian">Dietitian</option>
                      <option value="admin">Admin</option>
                    </select>
                  </td>
                  <td className="px-6 py-4">
                    <span className={cn(
                      "inline-flex items-center px-2.5 py-1 text-xs font-medium rounded-full",
                      user.isActive
                        ? 'bg-primary/10 text-primary'
                        : 'bg-destructive/10 text-destructive'
                    )}>
                      <span className={cn(
                        "w-1.5 h-1.5 rounded-full mr-1.5",
                        user.isActive ? 'bg-primary' : 'bg-destructive'
                      )} />
                      {user.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-muted-foreground">
                      {new Date(user.createdAt).toLocaleDateString()}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-1">
                      {/* Only show deactivate/activate for non-admin users */}
                      {user.role !== 'admin' && (
                        <button
                          onClick={() => handleToggleStatus(user._id, user.isActive)}
                          className={cn(
                            "p-2 rounded-lg transition-colors",
                            user.isActive
                              ? 'text-amber-600 hover:bg-amber-50'
                              : 'text-primary hover:bg-primary/10'
                          )}
                          title={user.isActive ? 'Deactivate user' : 'Activate user'}
                        >
                          {user.isActive ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                        </button>
                      )}
                      {/* Only show delete for non-admin users */}
                      {user.role !== 'admin' && (
                        <button
                          onClick={() => handleDeleteUser(user._id)}
                          className="p-2 text-destructive hover:bg-destructive/10 rounded-lg transition-colors"
                          title="Delete user"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {(!Array.isArray(users) || users.length === 0) && (
          <div className="py-16 text-center">
            <Users className="w-12 h-12 text-muted-foreground/30 mx-auto mb-3" />
            <p className="text-muted-foreground">No users found</p>
          </div>
        )}
      </Card>

      {/* Results count */}
      {Array.isArray(users) && users.length > 0 && (
        <p className="text-sm text-muted-foreground text-center">
          Showing {users.length} user{users.length !== 1 ? 's' : ''}
        </p>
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

export default AdminUsersPage;
