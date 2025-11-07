'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { KPICard } from '@/components/dashboard/kpi-card';
import { CheckCircle, Clock, AlertCircle, TrendingUp, Calendar, AlertTriangle, Zap, Activity, Globe } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { ResponsiveTabs } from '@/components/ui/responsive-tabs';
import { Header } from '@/components/layout/header';
import { TicketTab } from '@/components/dashboard/ticket-tab';
import { logout, getCurrentUser, getUserData } from '@/lib/firebase/auth';
import { getDashboards } from '@/lib/firebase/firestore';
import type { User, Dashboard } from '@/lib/types/firestore';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Progress } from '@/components/ui/progress';
import { useTheme } from 'next-themes';
import { useEffect } from 'react';
import {
  getWebsiteTasks,
  getWebsiteMilestones,
  getWebsiteChanges,
  getWebsitePerformance,
  getWebsiteDashboardData
} from '@/lib/firebase/firestore';
import type {
  WebsiteTask,
  WebsiteMilestone,
  WebsiteChange,
  WebsitePerformance,
  WebsiteDashboardData
} from '@/lib/types/firestore';

// Fallback data if no data exists in Firestore
const fallbackWebsiteDashboardData = {
  summary: {
    tasksCompleted: 47,
    tasksInProgress: 8,
    tasksPending: 12,
    projectProgress: 68,
    tasksThisWeek: 5,
    openIssues: 3,
  },
  previousSummary: {
    tasksCompleted: 42,
    tasksInProgress: 10,
    tasksPending: 15,
    projectProgress: 62,
    tasksThisWeek: 3,
    openIssues: 5,
  },
  milestones: [
    { name: 'Design Phase', progress: 100, status: 'completed' as const, dueDate: '2025-01-15' },
    { name: 'Development Phase', progress: 75, status: 'in-progress' as const, dueDate: '2025-02-28' },
    { name: 'Testing & QA', progress: 30, status: 'in-progress' as const, dueDate: '2025-03-15' },
    { name: 'Launch', progress: 0, status: 'pending' as const, dueDate: '2025-03-31' }
  ],
  tasks: [
    { title: 'Homepage redesign', status: 'done' as const, priority: 'high' as const, assignee: 'Design Team', completedDate: '2025-01-10' },
    { title: 'API integration', status: 'in-progress' as const, priority: 'high' as const, assignee: 'Dev Team', progress: 60 },
    { title: 'Mobile responsiveness', status: 'in-progress' as const, priority: 'medium' as const, assignee: 'Dev Team', progress: 40 },
    { title: 'SEO optimization', status: 'todo' as const, priority: 'medium' as const, assignee: 'Marketing Team' },
    { title: 'Payment gateway', status: 'blocked' as const, priority: 'urgent' as const, assignee: 'Dev Team', blocker: 'Waiting for API credentials' },
    { title: 'User dashboard', status: 'in-progress' as const, priority: 'high' as const, assignee: 'Dev Team', progress: 80 },
    { title: 'Email notifications', status: 'todo' as const, priority: 'low' as const, assignee: 'Backend Team' },
    { title: 'Analytics integration', status: 'done' as const, priority: 'medium' as const, assignee: 'Dev Team', completedDate: '2025-01-05' },
  ],
  performance: {
    uptime: 99.9,
    avgLoadTime: 1.2,
    lighthouseScores: {
      performance: 95,
      accessibility: 92,
      seo: 88,
      bestPractices: 90
    }
  },
  recentChanges: [
    { type: 'feature' as const, title: 'User authentication system', date: '2025-01-12', description: 'Implemented secure login and registration' },
    { type: 'improvement' as const, title: 'Database query optimization', date: '2025-01-10', description: 'Improved page load times by 40%' },
    { type: 'bugfix' as const, title: 'Fixed mobile menu overlay', date: '2025-01-08', description: 'Resolved z-index issue on mobile devices' },
    { type: 'deployment' as const, title: 'Version 2.1.0 deployed', date: '2025-01-07', description: 'New features and performance improvements' },
  ]
};

export default function WebsiteDashboardPage() {
  const [userData, setUserData] = useState<User | null>(null);
  const [dashboards, setDashboards] = useState<(Dashboard & { id: string })[]>([]);
  const [selectedDashboard, setSelectedDashboard] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [taskFilter, setTaskFilter] = useState<string>('all');

  // Website dashboard data from Firestore
  const [dashboardData, setDashboardData] = useState<any>(fallbackWebsiteDashboardData);
  const [tasks, setTasks] = useState<(WebsiteTask & { id: string })[]>([]);
  const [milestones, setMilestones] = useState<(WebsiteMilestone & { id: string })[]>([]);
  const [recentChanges, setRecentChanges] = useState<(WebsiteChange & { id: string })[]>([]);
  const [performance, setPerformance] = useState<WebsitePerformance | null>(null);

  const router = useRouter();
  const { theme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentTheme = mounted ? (resolvedTheme || theme) : 'light';
  const bgImage = currentTheme === 'dark' ? '/marketing-background.jpeg' : '/marketing-background-light.jpeg';

  useEffect(() => {
    const loadData = async () => {
      const user = getCurrentUser();
      if (user) {
        const data = await getUserData(user.uid);
        setUserData(data);

        // Load website dashboards
        if (data?.clientId) {
          const allDashboards = await getDashboards(data.clientId);
          // Filter only website-development type
          const websiteDashboards = allDashboards.filter(d => d.type === 'website-development');
          setDashboards(websiteDashboards);

          if (websiteDashboards.length > 0) {
            setSelectedDashboard(websiteDashboards[0].id);
          }
        }
      }
      setLoading(false);
    };
    loadData();
  }, []);

  // Load website dashboard data when dashboard is selected
  useEffect(() => {
    const loadWebsiteData = async () => {
      if (!userData?.clientId || !selectedDashboard) return;

      try {
        const [tasksData, milestonesData, changesData, performanceData, summaryData] = await Promise.all([
          getWebsiteTasks(userData.clientId, selectedDashboard),
          getWebsiteMilestones(userData.clientId, selectedDashboard),
          getWebsiteChanges(userData.clientId, selectedDashboard),
          getWebsitePerformance(userData.clientId, selectedDashboard),
          getWebsiteDashboardData(userData.clientId, selectedDashboard)
        ]);

        // Update state with fetched data or use fallback
        setTasks(tasksData.length > 0 ? tasksData : fallbackWebsiteDashboardData.tasks as any);
        setMilestones(milestonesData.length > 0 ? milestonesData : fallbackWebsiteDashboardData.milestones as any);
        setRecentChanges(changesData.length > 0 ? changesData : fallbackWebsiteDashboardData.recentChanges as any);
        setPerformance(performanceData || fallbackWebsiteDashboardData.performance);
        setDashboardData(summaryData || fallbackWebsiteDashboardData);
      } catch (error) {
        console.error('Error loading website data:', error);
        // Use fallback data on error
        setTasks(fallbackWebsiteDashboardData.tasks as any);
        setMilestones(fallbackWebsiteDashboardData.milestones as any);
        setRecentChanges(fallbackWebsiteDashboardData.recentChanges as any);
        setPerformance(fallbackWebsiteDashboardData.performance);
        setDashboardData(fallbackWebsiteDashboardData);
      }
    };

    loadWebsiteData();
  }, [userData, selectedDashboard]);

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const handleDashboardSwitch = () => {
    router.push('/select-dashboard');
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen gap-4">
        <LoadingSpinner size="lg" />
        <p className="text-sm text-muted-foreground">Loading dashboard...</p>
      </div>
    );
  }

  if (!userData) {
    return null;
  }

  const filteredTasks = taskFilter === 'all'
    ? tasks
    : tasks.filter((t: WebsiteTask) => t.status === taskFilter);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'done': return 'bg-green-500';
      case 'in-progress': return 'bg-blue-500';
      case 'todo': return 'bg-gray-400';
      case 'blocked': return 'bg-red-500';
      default: return 'bg-gray-400';
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'bg-red-100 text-red-800 border-red-300';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-300';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-300';
      case 'low': return 'bg-green-100 text-green-800 border-green-300';
      default: return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getChangeTypeColor = (type: string) => {
    switch (type) {
      case 'feature': return 'bg-blue-100 text-blue-800';
      case 'bugfix': return 'bg-red-100 text-red-800';
      case 'improvement': return 'bg-green-100 text-green-800';
      case 'deployment': return 'bg-purple-100 text-purple-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <ProtectedRoute allowedRoles={userData.role === 'admin' ? ['admin'] : ['client']}>
      <div className="flex flex-col min-h-screen">
        <Header
          onLogout={handleLogout}
          showSidebarTrigger={false}
          showDashboardSwitcher={true}
          onDashboardSwitch={handleDashboardSwitch}
        />
        <div className="flex-1">
          <div className="flex flex-1 flex-col gap-4 p-2 sm:p-4 lg:p-6 pt-4 sm:pt-6">
            {/* Background Image Section */}
            <div className="relative mb-6">
              {/* Background Image */}
              <div
                className="absolute inset-0 overflow-hidden -mx-2 sm:-mx-4 lg:-mx-6 -mt-4 sm:-mt-6"
                style={{ height: '90%' }}
              >
                <Image
                  src={bgImage}
                  alt="Background"
                  fill
                  className="object-cover"
                  priority
                  style={{ filter: 'blur(20px)' }}
                />
                <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/50 to-background" style={{ backdropFilter: 'blur(100px)' }} />
              </div>

              {/* Greeting */}
              <div className="mb-5 relative z-10">
                <h1 className={`text-4xl sm:text-5xl md:text-6xl lg:text-7xl font-bold leading-tight ${currentTheme === 'dark' ? 'text-white' : 'text-black'}`}>
                  Hello! Bilal
                </h1>
                <span className={`text-xs sm:text-sm font-medium block drop-shadow-lg ${currentTheme === 'dark' ? 'text-white' : 'text-black'}`}>
                  View your website development progress
                </span>
              </div>

              {/* KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 items-end relative z-10">
                <KPICard
                  title="Tasks Done"
                  value={dashboardData.summary.tasksCompleted}
                  previousValue={dashboardData.previousSummary.tasksCompleted}
                  icon={CheckCircle}
                  color="green"
                />
                <KPICard
                  title="In Progress"
                  value={dashboardData.summary.tasksInProgress}
                  previousValue={dashboardData.previousSummary.tasksInProgress}
                  icon={Clock}
                  color="blue"
                />
                <KPICard
                  title="Pending"
                  value={dashboardData.summary.tasksPending}
                  previousValue={dashboardData.previousSummary.tasksPending}
                  icon={AlertCircle}
                  color="orange"
                />
                <KPICard
                  title="Progress"
                  value={dashboardData.summary.projectProgress}
                  previousValue={dashboardData.previousSummary.projectProgress}
                  formatValue={(v) => `${v}%`}
                  icon={TrendingUp}
                  color="purple"
                />
                <KPICard
                  title="This Week"
                  value={dashboardData.summary.tasksThisWeek}
                  previousValue={dashboardData.previousSummary.tasksThisWeek}
                  icon={Calendar}
                  color="blue"
                />
                <KPICard
                  title="Issues"
                  value={dashboardData.summary.openIssues}
                  previousValue={dashboardData.previousSummary.openIssues}
                  icon={AlertTriangle}
                  color="pink"
                />
              </div>
            </div>

            {/* Tabs for different views */}
            <ResponsiveTabs
              defaultValue="overview"
              className="w-full"
              tabs={[
                {
                  value: 'overview',
                  label: 'Project Overview',
                  mobileLabel: 'Overview',
                  content: (
                    <div className="space-y-6">
                      {/* Milestones */}
                      <Card>
                        <CardHeader>
                          <CardTitle>Project Milestones</CardTitle>
                          <CardDescription>Track major project phases</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {milestones.map((milestone: WebsiteMilestone, index: number) => (
                            <div key={index} className="space-y-2">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                  <span className="font-medium">{milestone.name}</span>
                                  <span
                                    className={`text-xs px-2 py-1 rounded-none ${
                                      milestone.status === 'completed'
                                        ? 'bg-green-100 text-green-800'
                                        : milestone.status === 'in-progress'
                                        ? 'bg-blue-100 text-blue-800'
                                        : 'bg-gray-100 text-gray-800'
                                    }`}
                                  >
                                    {milestone.status.replace('-', ' ')}
                                  </span>
                                </div>
                                <span className="text-sm text-muted-foreground">
                                  Due: {new Date(milestone.dueDate).toLocaleDateString()}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <Progress value={milestone.progress} className="flex-1" />
                                <span className="text-sm font-medium min-w-[3rem] text-right">
                                  {milestone.progress}%
                                </span>
                              </div>
                            </div>
                          ))}
                        </CardContent>
                      </Card>

                      {/* Recent Changes */}
                      <Card>
                        <CardHeader>
                          <CardTitle>Recent Changes</CardTitle>
                          <CardDescription>Latest updates and deployments</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-3">
                          {recentChanges.map((change: WebsiteChange, index: number) => (
                            <div
                              key={index}
                              className="flex gap-3 pb-3 border-b last:border-0 last:pb-0"
                            >
                              <div className="flex-1 space-y-1">
                                <div className="flex items-center gap-2">
                                  <span
                                    className={`text-xs px-2 py-1 rounded-none ${getChangeTypeColor(
                                      change.type
                                    )}`}
                                  >
                                    {change.type}
                                  </span>
                                  <span className="font-medium">{change.title}</span>
                                </div>
                                <p className="text-sm text-muted-foreground">{change.description}</p>
                                <p className="text-xs text-muted-foreground">
                                  {new Date(change.date).toLocaleDateString()}
                                </p>
                              </div>
                            </div>
                          ))}
                        </CardContent>
                      </Card>
                    </div>
                  ),
                },
                {
                  value: 'tasks',
                  label: 'Tasks & Timeline',
                  mobileLabel: 'Tasks',
                  content: (
                    <div className="space-y-6">
                      <Card>
                        <CardHeader>
                          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <div>
                              <CardTitle>Task List</CardTitle>
                              <CardDescription>All project tasks and their status</CardDescription>
                            </div>
                            <div className="flex gap-2 flex-wrap">
                              {['all', 'todo', 'in-progress', 'done', 'blocked'].map((filter) => (
                                <button
                                  key={filter}
                                  onClick={() => setTaskFilter(filter)}
                                  className={`text-xs px-3 py-1 rounded-none border transition-colors ${
                                    taskFilter === filter
                                      ? 'bg-primary text-primary-foreground border-primary'
                                      : 'bg-background hover:bg-secondary border-border'
                                  }`}
                                >
                                  {filter === 'all' ? 'All' : filter.replace('-', ' ')}
                                </button>
                              ))}
                            </div>
                          </div>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-3">
                            {filteredTasks.map((task, index) => (
                              <div
                                key={index}
                                className="p-4 border rounded-none hover:bg-secondary/50 transition-colors"
                              >
                                <div className="flex items-start justify-between gap-4">
                                  <div className="flex-1 space-y-2">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <div className={`size-3 rounded-full ${getStatusColor(task.status)}`} />
                                      <span className="font-medium">{task.title}</span>
                                      <span
                                        className={`text-xs px-2 py-1 rounded-none border ${getPriorityColor(
                                          task.priority
                                        )}`}
                                      >
                                        {task.priority}
                                      </span>
                                    </div>
                                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                      <span>Assignee: {task.assignee}</span>
                                      {task.completedDate && (
                                        <span>
                                          Completed: {new Date(task.completedDate).toLocaleDateString()}
                                        </span>
                                      )}
                                      {task.blocker && (
                                        <span className="text-red-600">Blocked: {task.blocker}</span>
                                      )}
                                    </div>
                                    {task.status === 'in-progress' && task.progress !== undefined && (
                                      <div className="flex items-center gap-2">
                                        <Progress value={task.progress} className="flex-1 max-w-xs" />
                                        <span className="text-sm">{task.progress}%</span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  ),
                },
                {
                  value: 'performance',
                  label: 'Performance Metrics',
                  mobileLabel: 'Performance',
                  content: (
                    <div className="space-y-6">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        {/* Uptime */}
                        <Card>
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                              <Activity className="size-5" />
                              Uptime
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="text-4xl font-bold text-green-600">
                              {performance?.uptime ?? 0}%
                            </div>
                            <p className="text-sm text-muted-foreground mt-2">Last 30 days</p>
                          </CardContent>
                        </Card>

                        {/* Load Time */}
                        <Card>
                          <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                              <Zap className="size-5" />
                              Avg Load Time
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="text-4xl font-bold text-blue-600">
                              {performance?.avgLoadTime ?? 0}s
                            </div>
                            <p className="text-sm text-muted-foreground mt-2">Average page load</p>
                          </CardContent>
                        </Card>
                      </div>

                      {/* Lighthouse Scores */}
                      <Card>
                        <CardHeader>
                          <CardTitle className="flex items-center gap-2">
                            <Globe className="size-5" />
                            Lighthouse Scores
                          </CardTitle>
                          <CardDescription>Website quality metrics</CardDescription>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          {performance?.lighthouseScores && Object.entries(performance.lighthouseScores).map(
                            ([key, value]) => (
                              <div key={key} className="space-y-2">
                                <div className="flex items-center justify-between">
                                  <span className="text-sm font-medium capitalize">
                                    {key.replace(/([A-Z])/g, ' $1').trim()}
                                  </span>
                                  <span className="text-sm font-bold">{value}/100</span>
                                </div>
                                <Progress value={value} className="h-2" />
                              </div>
                            )
                          )}
                        </CardContent>
                      </Card>
                    </div>
                  ),
                },
                      {
                        value: 'communication',
                        label: 'Support Tickets',
                        mobileLabel: 'Tickets',
                        content: (
                          <div className="space-y-6">
                            <TicketTab
                              clientId={userData.clientId!}
                              userDisplayName={userData.displayName}
                              selectedDashboardId={selectedDashboard}
                            />
                          </div>
                        )
                      }
              ]}
            />
          </div>
        </div>
      </div>
    </ProtectedRoute>
  );
}
