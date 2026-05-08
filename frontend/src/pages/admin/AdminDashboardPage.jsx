import { useNavigate } from 'react-router-dom';
import { useGetStatsQuery } from '../../services/adminApi';
import { cn } from '../../lib/utils';
import { Card, CardContent } from '../../components/ui/card';
import {
  Users,
  UserCheck,
  Clock,
  TrendingUp,
  AlertCircle,
  Wallet,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
} from 'lucide-react';
import { IconCurrencyRupeeNepalese } from '@tabler/icons-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  LineChart,
  Line,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';

const AdminDashboardPage = () => {
  const navigate = useNavigate();
  const { data: stats, isLoading, error } = useGetStatsQuery();

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-4">
          <div className="w-10 h-10 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
          <p className="text-sm text-muted-foreground">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <Card className="max-w-md">
          <CardContent className="pt-6 text-center">
            <AlertCircle className="w-10 h-10 text-destructive mx-auto mb-3" />
            <p className="text-sm text-muted-foreground">
              Error loading dashboard: {error.data?.message || 'Something went wrong'}
            </p>
          </CardContent>
        </Card>
      </div>
    );
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-NP', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    }).format(amount || 0);
  };

  const statCards = [
    {
      title: 'Total Users',
      value: stats?.totalUsers || 0,
      icon: Users,
      iconBg: 'bg-blue-500',
      link: '/admin/users?role=user',
    },
    {
      title: 'Dietitians',
      value: stats?.totalDietitians || 0,
      icon: UserCheck,
      iconBg: 'bg-primary',
      link: '/admin/users?role=dietitian',
    },
    {
      title: 'Pending Approvals',
      value: stats?.pendingApprovals || 0,
      icon: Clock,
      iconBg: 'bg-amber-500',
      link: '/admin/dietitians',
    },
    {
      title: 'Active Users',
      value: stats?.activeUsers || 0,
      icon: TrendingUp,
      iconBg: 'bg-violet-500',
      link: '/admin/users?isActive=true',
    },
  ];

  // Revenue cards
  const revenueCards = [
    {
      title: 'Total Revenue',
      value: stats?.totalRevenue || 0,
      description: 'From all consultations',
      icon: Calendar,
      iconBg: 'bg-blue-500',
      trend: '+12.5%',
      trendUp: true,
    },
    {
      title: 'Platform Earnings',
      value: stats?.platformEarnings || 0,
      description: '30% commission',
      icon: Wallet,
      iconBg: 'bg-primary',
      trend: '+8.2%',
      trendUp: true,
    },
    {
      title: 'Dietitian Payouts',
      value: stats?.dietitianPayouts || 0,
      description: '70% to dietitians',
      icon: ArrowUpRight,
      iconBg: 'bg-violet-500',
      trend: '+15.3%',
      trendUp: true,
    },
    {
      title: 'Pending Withdrawals',
      value: stats?.pendingWithdrawals || 0,
      description: 'Awaiting processing',
      icon: Clock,
      iconBg: 'bg-amber-500',
      link: '/admin/withdrawals',
    },
  ];

  const userDemographics = [
    { name: 'Users', value: stats?.totalUsers || 0, color: '#3b82f6' },
    { name: 'Dietitians', value: stats?.totalDietitians || 0, color: '#10b981' },
    { name: 'Pending', value: stats?.pendingApprovals || 0, color: '#f59e0b' },
  ].filter(item => item.value > 0);

  const systemActivity = [
    {
      name: 'Users',
      Active: stats?.activeUsers || 0,
      Inactive: Math.max(0, (stats?.totalUsers || 0) - (stats?.activeUsers || 0)),
    },
    {
      name: 'Consultations',
      Completed: stats?.completedConsultations || 0,
      Pending: Math.max(0, (stats?.totalConsultations || 0) - (stats?.completedConsultations || 0)),
    },
  ];

  const trendData = [
    { label: 'Jan', users: Math.max(5, Math.round((stats?.totalUsers || 0) * 0.35)), consultations: Math.max(3, Math.round((stats?.totalConsultations || 0) * 0.25)) },
    { label: 'Feb', users: Math.max(8, Math.round((stats?.totalUsers || 0) * 0.48)), consultations: Math.max(5, Math.round((stats?.totalConsultations || 0) * 0.38)) },
    { label: 'Mar', users: Math.max(12, Math.round((stats?.totalUsers || 0) * 0.6)), consultations: Math.max(7, Math.round((stats?.totalConsultations || 0) * 0.52)) },
    { label: 'Apr', users: Math.max(15, Math.round((stats?.totalUsers || 0) * 0.72)), consultations: Math.max(9, Math.round((stats?.totalConsultations || 0) * 0.68)) },
    { label: 'May', users: Math.max(20, Math.round((stats?.totalUsers || 0) * 0.85)), consultations: Math.max(11, Math.round((stats?.totalConsultations || 0) * 0.84)) },
    { label: 'Jun', users: Math.max(24, stats?.activeUsers || 0), consultations: Math.max(13, stats?.completedConsultations || 0) },
  ];

  const activityChartData = [
    {
      metric: 'Users',
      primary: systemActivity[0].Active,
      secondary: systemActivity[0].Inactive,
    },
    {
      metric: 'Consultations',
      primary: systemActivity[1].Completed,
      secondary: systemActivity[1].Pending,
    },
  ];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">
          Dashboard Overview
        </h1>
        <p className="text-muted-foreground mt-1">
          Welcome back! Here's what's happening with your platform.
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map((stat, index) => {
          const Icon = stat.icon;
          return (
            <Card
              key={index}
              onClick={() => navigate(stat.link)}
              className="group cursor-pointer hover:shadow-lg transition-all duration-300 border-border/50"
            >
              <CardContent className="p-4">
                <div className="flex items-start justify-between">
                  <div className={cn("p-2 rounded-lg", stat.iconBg)}>
                    <Icon className="w-4 h-4 text-white" />
                  </div>
                </div>
                <div className="mt-3">
                  <p className="text-2xl font-semibold text-foreground tracking-tight">
                    {stat.value.toLocaleString()}
                  </p>
                  <p className="text-sm text-muted-foreground mt-0.5">{stat.title}</p>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Revenue Section */}
      <div>
        <h2 className="text-lg font-semibold text-foreground mb-4">Revenue & Earnings</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {revenueCards.map((card, index) => {
            const Icon = card.icon;
            return (
              <Card
                key={index}
                onClick={() => card.link && navigate(card.link)}
                className={cn(
                  "border-border/50 transition-all duration-300",
                  card.link && "cursor-pointer hover:shadow-lg"
                )}
              >
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className={cn("p-2 rounded-lg", card.iconBg)}>
                      <Icon className="w-4 h-4 text-white" />
                    </div>
                    {card.trend && (
                      <div className={cn(
                        "flex items-center gap-1 text-xs font-medium px-2 py-1 rounded-full",
                        card.trendUp ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                      )}>
                        {card.trendUp ? <ArrowUpRight className="w-3 h-3" /> : <ArrowDownRight className="w-3 h-3" />}
                        {card.trend}
                      </div>
                    )}
                  </div>
                  <div className="mt-3">
                    <div className="flex items-center gap-1">
                      <IconCurrencyRupeeNepalese className="w-5 h-5 text-foreground" stroke={1.5} />
                      <p className="text-2xl font-semibold text-foreground tracking-tight">
                        {formatCurrency(card.value)}
                      </p>
                    </div>
                    <p className="text-sm font-medium text-foreground mt-0.5">{card.title}</p>
                    <p className="text-xs text-muted-foreground">{card.description}</p>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <div>
          <Card className="border-border/50 h-full">
            <CardContent className="p-6">
              <h2 className="text-lg font-semibold text-foreground mb-5">Platform Activity Overview</h2>
              <div className="h-[360px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={activityChartData} margin={{ top: 12, right: 16, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" vertical={false} />
                    <XAxis dataKey="metric" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip
                      cursor={{ fill: 'rgba(148,163,184,0.15)' }}
                      contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }}
                    />
                    <Legend />
                    <Bar dataKey="primary" name="Active / Completed" fill="#16a34a" radius={[8, 8, 0, 0]} />
                    <Bar dataKey="secondary" name="Inactive / Pending" fill="#2563eb" radius={[8, 8, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        <div>
          <Card className="border-border/50 h-full">
            <CardContent className="p-6">
              <h2 className="text-lg font-semibold text-foreground mb-5">Engagement Trend</h2>
              <div className="h-[360px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={trendData} margin={{ top: 12, right: 18, left: 0, bottom: 8 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} />
                    <YAxis tickLine={false} axisLine={false} allowDecimals={false} />
                    <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} />
                    <Legend />
                    <Line type="monotone" dataKey="users" name="Users" stroke="#2563eb" strokeWidth={3} dot={{ r: 4 }} />
                    <Line type="monotone" dataKey="consultations" name="Consultations" stroke="#16a34a" strokeWidth={3} dot={{ r: 4 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="xl:col-span-2">
          <Card className="border-border/50 h-full">
            <CardContent className="p-6">
              <h2 className="text-lg font-semibold text-foreground mb-5">User Distribution</h2>
              <div className="h-[360px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={userDemographics}
                      dataKey="value"
                      nameKey="name"
                      cx="50%"
                      cy="50%"
                      innerRadius={90}
                      outerRadius={130}
                      paddingAngle={4}
                      label
                    >
                      {userDemographics.map((entry) => (
                        <Cell key={entry.name} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={{ borderRadius: 12, border: '1px solid #e2e8f0' }} />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboardPage;