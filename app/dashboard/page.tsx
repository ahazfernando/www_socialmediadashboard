'use client';

import { useState, useEffect } from 'react';
import Image from 'next/image';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { KPICard } from '@/components/dashboard/kpi-card';
import { WeeklyOverviewChart, DailyPerformanceChart, FollowerGrowthChart } from '@/components/dashboard/charts';
import { LinkedInWeeklyOverviewChart, LinkedInDailyPerformanceChart, LinkedInFollowerGrowthChart, LinkedInEngagementBreakdownChart, LinkedInPageVisitorsChart } from '@/components/dashboard/linkedin-charts';
import { Eye, Heart, TrendingUp, Users, MousePointerClick, UserPlus, Star } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { SidebarProvider, SidebarInset } from '@/components/ui/sidebar';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { ResponsiveTabs } from '@/components/ui/responsive-tabs';
import { getDashboards, getWeeklyReports, getLatestWeeklyReport, getLinkedInWeeklyReports, getLatestLinkedInWeeklyReport, getClient } from '@/lib/firebase/firestore';
import { onAuthChange, getUserData, logout } from '@/lib/firebase/auth';
import { useTheme } from 'next-themes';
import { useRouter } from 'next/navigation';
import type { Dashboard, WeeklyReport, LinkedInWeeklyReport, User, Client } from '@/lib/types/firestore';
import { PostsGrid } from '@/components/dashboard/posts-grid';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { TicketTab } from '@/components/dashboard/ticket-tab';
import { Header } from '@/components/layout/header';

export default function DashboardPage() {
  const [userData, setUserData] = useState<User | null>(null);
  const [clientData, setClientData] = useState<(Client & { id: string }) | null>(null);
  const [dashboards, setDashboards] = useState<(Dashboard & { id: string })[]>([]);
  const [selectedDashboard, setSelectedDashboard] = useState<string>('');
  const [reports, setReports] = useState<WeeklyReport[]>([]);
  const [latestReport, setLatestReport] = useState<WeeklyReport | null>(null);
  const [linkedInReports, setLinkedInReports] = useState<(LinkedInWeeklyReport & { id: string })[]>([]);
  const [latestLinkedInReport, setLatestLinkedInReport] = useState<(LinkedInWeeklyReport & { id: string }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingReports, setLoadingReports] = useState(false);
  const router = useRouter();
  const { theme, resolvedTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const currentTheme = mounted ? (resolvedTheme || theme) : 'light';
  const bgImage = currentTheme === 'dark' ? '/marketing-background.jpeg' : '/marketing-background-light.jpeg';

  const loadClientDashboard = async (clientId: string) => {
    try {
      const [allDashboards, client] = await Promise.all([
        getDashboards(clientId),
        getClient(clientId)
      ]);

      // Filter only marketing dashboards
      const marketingDashboards = allDashboards.filter(d => d.type === 'marketing');
      setDashboards(marketingDashboards);
      setClientData(client);

      if (marketingDashboards.length > 0) {
        setSelectedDashboard(marketingDashboards[0].id);
      }
      setLoading(false);
    } catch (error) {
      console.error('Error loading dashboard:', error);
      setLoading(false);
    }
  };

  const loadReports = async (clientId: string, dashboardId: string, platform: string) => {
    try {
      setLoadingReports(true);

      // Immediately clear all reports to prevent flickering
      setReports([]);
      setLatestReport(null);
      setLinkedInReports([]);
      setLatestLinkedInReport(null);

      if (platform === 'linkedin') {
        // Load LinkedIn reports
        const linkedInReportsList = await getLinkedInWeeklyReports(clientId, dashboardId);
        setLinkedInReports(linkedInReportsList);
        const latestLinkedIn = await getLatestLinkedInWeeklyReport(clientId, dashboardId);
        setLatestLinkedInReport(latestLinkedIn);
      } else {
        // Load Facebook/Instagram reports
        const reportsList = await getWeeklyReports(clientId, dashboardId);
        setReports(reportsList);
        const latest = await getLatestWeeklyReport(clientId, dashboardId);
        setLatestReport(latest);
      }
    } catch (error) {
      console.error('Error loading reports:', error);
    } finally {
      setLoadingReports(false);
    }
  };

  // Use onAuthStateChanged — getCurrentUser() is often null on first paint before persistence restores.
  useEffect(() => {
    const unsubscribe = onAuthChange(async (firebaseUser) => {
      if (!firebaseUser) {
        setUserData(null);
        setLoading(false);
        router.push('/login');
        return;
      }
      const data = await getUserData(firebaseUser.uid);
      setUserData(data);
      if (!data) {
        setLoading(false);
        router.push('/login');
        return;
      }
      if (data.role === 'admin') {
        setLoading(false);
        router.push('/admin');
        return;
      }
      if (data.role === 'client' && data.clientId) {
        await loadClientDashboard(data.clientId);
        return;
      }
      // Client without clientId or unknown role — stop loading so UI can show empty/error state
      setLoading(false);
    });
    return () => unsubscribe();
  }, [router]);

  useEffect(() => {
    if (selectedDashboard && userData) {
      const clientId = userData.role === 'client' ? userData.clientId! : '';
      const dashboard = dashboards.find(d => d.id === selectedDashboard);
      if (clientId && dashboard) {
        loadReports(clientId, selectedDashboard, dashboard.platform);
      }
    }
  }, [selectedDashboard, userData, dashboards]);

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
      </div>
    );
  }

  if (!userData) {
    return null;
  }

  const previousReport = reports.length > 1 ? reports[1] : null;

  return (
    <ProtectedRoute allowedRoles={userData.role === 'admin' ? ['admin'] : ['client']}>
      <div className="flex flex-col min-h-screen">
        <SidebarProvider>
          <div className="flex flex-col lg:flex-row flex-1 min-h-screen">
            <AppSidebar
              userData={userData}
              dashboards={dashboards}
              selectedDashboard={selectedDashboard}
              onDashboardChange={setSelectedDashboard}
              className="hidden lg:flex"
            />
            <div className="flex flex-col flex-1 min-h-screen">
              <Header onLogout={handleLogout} showSidebarTrigger={true} showDashboardSwitcher={false} onDashboardSwitch={handleDashboardSwitch} />
              <SidebarInset className="flex-1">
                <div className="flex flex-1 flex-col gap-4 p-2 sm:p-4 lg:p-6 pt-4 sm:pt-6">
            {userData.role === 'client' && (() => {
              // Show loading spinner if reports are being loaded
              if (loadingReports) {
                return (
                  <div className="flex flex-col items-center justify-center min-h-screen gap-4">
                    <LoadingSpinner size="lg" />
                  </div>
                );
              }

              const currentDashboard = dashboards.find(d => d.id === selectedDashboard);
              const platform = currentDashboard?.platform || 'facebook';
              const previousLinkedInReport = linkedInReports.length > 1 ? linkedInReports[1] : null;

              // Get contact name from client and generate description
              const contactName = clientData?.contactPersonFirstName || 'there';
              const dashboardType = currentDashboard?.type || 'marketing';

              const getGreetingDescription = (type: string, platform: string) => {
                switch (type) {
                  case 'marketing':
                    if (platform === 'linkedin') return 'View your weekly social media performance';
                    return 'View your weekly social media performance metrics thru this dashboard';
                  case 'website-development':
                    return 'View your website development progress';
                  default:
                    return 'View your dashboard';
                }
              };

              // LinkedIn Dashboard
              if (platform === 'linkedin' && latestLinkedInReport) {
                return (
                  <>
                    {/* Background Image Section */}
                    <div className="relative mb-6">
                      {/* Background Image */}
                      <div className="absolute inset-0 overflow-hidden -mx-2 sm:-mx-4 lg:-mx-6 -mt-4 sm:-mt-6" style={{ height: '90%' }}>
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
                          Hello! {contactName}
                        </h1>
                        <span className={`text-xs sm:text-sm font-medium block drop-shadow-lg ${currentTheme === 'dark' ? 'text-white' : 'text-black'}`}>
                          {getGreetingDescription(dashboardType, platform)}
                        </span>
                      </div>

                      {/* KPI Cards */}
                      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 items-end relative z-10 px-2 sm:px-0">
                      <KPICard
                        title="Total Impressions"
                        value={latestLinkedInReport.summary.totalImpressions}
                        previousValue={previousLinkedInReport?.summary.totalImpressions}
                        icon={Eye}
                        color="blue"
                      />
                      <KPICard
                        title="Engagement Rate"
                        value={latestLinkedInReport.summary.averageEngagementRate * 100}
                        previousValue={previousLinkedInReport ? previousLinkedInReport.summary.averageEngagementRate * 100 : undefined}
                        formatValue={(v) => `${v.toFixed(1)}%`}
                        icon={Heart}
                        color="pink"
                      />
                      <KPICard
                        title="Page Views"
                        value={latestLinkedInReport.summary.totalPageViews}
                        previousValue={previousLinkedInReport?.summary.totalPageViews}
                        icon={Eye}
                        color="orange"
                      />
                      <KPICard
                        title="Unique Visitors"
                        value={latestLinkedInReport.summary.totalUniqueVisitors}
                        previousValue={previousLinkedInReport?.summary.totalUniqueVisitors}
                        icon={Users}
                        color="purple"
                      />
                      <KPICard
                        title="New Followers"
                        value={latestLinkedInReport.summary.totalFollowers}
                        previousValue={previousLinkedInReport?.summary.totalFollowers}
                        icon={UserPlus}
                        color="blue"
                      />
                      <KPICard
                        title="Organic Followers"
                        value={latestLinkedInReport.summary.totalOrganicFollowers}
                        previousValue={previousLinkedInReport?.summary.totalOrganicFollowers}
                        icon={Star}
                        color="orange"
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
                          label: 'Performance Overview',
                          content: (
                            <div className="space-y-6 px-2 sm:px-0">
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <LinkedInWeeklyOverviewChart reports={linkedInReports} />
                                <LinkedInDailyPerformanceChart dailyData={latestLinkedInReport.dailyData} />
                              </div>
                            </div>
                          )
                        },
                        {
                          value: 'growth',
                          label: 'Growth Analytics',
                          content: (
                            <div className="space-y-6 px-2 sm:px-0">
                              <LinkedInFollowerGrowthChart reports={linkedInReports} />
                            </div>
                          )
                        },
                        {
                          value: 'analytics',
                          label: 'Detailed Analytics',
                          content: (
                            <div className="space-y-6 px-2 sm:px-0">
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <LinkedInEngagementBreakdownChart dailyData={latestLinkedInReport.dailyData} />
                                <LinkedInPageVisitorsChart dailyData={latestLinkedInReport.dailyData} />
                              </div>
                            </div>
                          )
                        },
                        {
                          value: 'communication',
                          label: 'Support Tickets',
                          content: (
                            <div className="space-y-6 px-2 sm:px-0">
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
                  </>
                );
              }

              // Facebook Dashboard
              if (platform === 'facebook' && latestReport) {
                return (
                  <>
                    {/* Background Image Section */}
                    <div className="relative mb-6">
                      {/* Background Image */}
                      <div className="absolute inset-0 overflow-hidden -mx-2 sm:-mx-4 lg:-mx-6 -mt-4 sm:-mt-6" style={{ height: '90%' }}>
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
                          Hello! {contactName}
                        </h1>
                        <span className={`text-xs sm:text-sm font-medium block drop-shadow-lg ${currentTheme === 'dark' ? 'text-white' : 'text-black'}`}>
                          {getGreetingDescription(dashboardType, platform)}
                        </span>
                      </div>

                      {/* KPI Cards */}
                      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mt-2 items-end relative z-10 px-2 sm:px-0">
                      <KPICard
                        title="Total Views"
                        value={latestReport.summary.totalViews}
                        previousValue={previousReport?.summary.totalViews}
                        icon={Eye}
                        color="blue"
                      />
                      {latestReport.summary.totalVideoViews != null && (
                        <KPICard
                          title="Total Video Views"
                          value={latestReport.summary.totalVideoViews ?? 0}
                          previousValue={previousReport?.summary.totalVideoViews}
                          icon={Eye}
                          color="purple"
                        />
                      )}
                      {latestReport.summary.totalReach != null ? (
                        <KPICard
                          title="Total Reach"
                          value={latestReport.summary.totalReach ?? 0}
                          previousValue={previousReport?.summary.totalReach}
                          icon={TrendingUp}
                          color="green"
                        />
                      ) : (
                        <KPICard
                          title="Total Viewers"
                          value={latestReport.summary.totalViewers ?? 0}
                          previousValue={previousReport?.summary.totalViewers}
                          icon={Users}
                          color="purple"
                        />
                      )}
                      <KPICard
                        title="Page Visits"
                        value={latestReport.summary.totalVisits}
                        previousValue={previousReport?.summary.totalVisits}
                        icon={Eye}
                        color="orange"
                      />
                      <KPICard
                        title="New Follows"
                        value={latestReport.summary.totalFollows}
                        previousValue={previousReport?.summary.totalFollows}
                        icon={UserPlus}
                        color="blue"
                      />
                      <KPICard
                        title="Interactions"
                        value={latestReport.summary.totalInteractions}
                        previousValue={previousReport?.summary.totalInteractions}
                        icon={Heart}
                        color="pink"
                      />
                      <KPICard
                        title="Link Clicks"
                        value={latestReport.summary.totalLinkClicks}
                        previousValue={previousReport?.summary.totalLinkClicks}
                        icon={MousePointerClick}
                        color="green"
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
                          label: 'Performance Overview',
                          mobileLabel: 'Performance',
                          content: (
                            <div className="space-y-6 px-2 sm:px-0">
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <WeeklyOverviewChart reports={reports} />
                                <DailyPerformanceChart dailyData={latestReport.dailyData} />
                              </div>
                            </div>
                          )
                        },
                        {
                          value: 'growth',
                          label: 'Growth Analytics',
                          mobileLabel: 'Growth',
                          content: (
                            <div className="space-y-6 px-2 sm:px-0">
                              <FollowerGrowthChart reports={reports} />
                            </div>
                          )
                        },
                        {
                          value: 'posts',
                          label: 'Recent Posts',
                          mobileLabel: 'Posts',
                          content: (
                            <div className="space-y-6 px-2 sm:px-0">
                              <PostsGrid reports={reports} platform={platform} />
                            </div>
                          )
                        },
                        {
                          value: 'communication',
                          label: 'Support Tickets',
                          mobileLabel: 'Tickets',
                          content: (
                            <div className="space-y-6 px-2 sm:px-0">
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
                  </>
                );
              }

              // Instagram Dashboard
              if (platform === 'instagram' && latestReport) {
                return (
                  <>
                    {/* Background Image Section */}
                    <div className="relative mb-6 px-2">
                      {/* Background Image */}
                      <div className="absolute inset-0 overflow-hidden -mx-2 sm:-mx-4 lg:-mx-6 -mt-4 sm:-mt-6" style={{ height: '90%' }}>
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
                          Hello! {contactName}
                        </h1>
                        <span className={`text-xs sm:text-sm font-medium block drop-shadow-lg ${currentTheme === 'dark' ? 'text-white' : 'text-black'}`}>
                          {getGreetingDescription(dashboardType, platform)}
                        </span>
                      </div>

                      {/* KPI Cards */}
                      <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4 mt-2 items-end relative z-10 px-2 sm:px-0">
                      <KPICard
                        title="Total Views"
                        value={latestReport.summary.totalViews}
                        previousValue={previousReport?.summary.totalViews}
                        icon={Eye}
                        color="blue"
                      />
                      {latestReport.summary.totalVideoViews != null && (
                        <KPICard
                          title="Total Video Views"
                          value={latestReport.summary.totalVideoViews ?? 0}
                          previousValue={previousReport?.summary.totalVideoViews}
                          icon={Eye}
                          color="purple"
                        />
                      )}
                      {latestReport.summary.totalReach != null ? (
                        <KPICard
                          title="Total Reach"
                          value={latestReport.summary.totalReach ?? 0}
                          previousValue={previousReport?.summary.totalReach}
                          icon={TrendingUp}
                          color="green"
                        />
                      ) : (
                        <KPICard
                          title="Total Viewers"
                          value={latestReport.summary.totalViewers ?? 0}
                          previousValue={previousReport?.summary.totalViewers}
                          icon={Users}
                          color="purple"
                        />
                      )}
                      <KPICard
                        title="Page Visits"
                        value={latestReport.summary.totalVisits}
                        previousValue={previousReport?.summary.totalVisits}
                        icon={Eye}
                        color="orange"
                      />
                      <KPICard
                        title="New Follows"
                        value={latestReport.summary.totalFollows}
                        previousValue={previousReport?.summary.totalFollows}
                        icon={UserPlus}
                        color="blue"
                      />
                      <KPICard
                        title="Interactions"
                        value={latestReport.summary.totalInteractions}
                        previousValue={previousReport?.summary.totalInteractions}
                        icon={Heart}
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
                          label: 'Performance Overview',
                          mobileLabel: 'Performance',
                          content: (
                            <div className="space-y-6 px-2 sm:px-0">
                              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <WeeklyOverviewChart reports={reports} />
                                <DailyPerformanceChart dailyData={latestReport.dailyData} />
                              </div>
                            </div>
                          )
                        },
                        {
                          value: 'growth',
                          label: 'Growth Analytics',
                          mobileLabel: 'Growth',
                          content: (
                            <div className="space-y-6 px-2 sm:px-0">
                              <FollowerGrowthChart reports={reports} />
                            </div>
                          )
                        },
                        {
                          value: 'posts',
                          label: 'Recent Posts',
                          mobileLabel: 'Posts',
                          content: (
                            <div className="space-y-6 px-2 sm:px-0">
                              <PostsGrid reports={reports} platform={platform} />
                            </div>
                          )
                        },
                        {
                          value: 'communication',
                          label: 'Support Tickets',
                          mobileLabel: 'Tickets',
                          content: (
                            <div className="space-y-6 px-2 sm:px-0">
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
                  </>
                );
              }

              // No data available
              if (selectedDashboard) {
                return (
                  <div className="flex flex-col items-center justify-center min-h-[400px] gap-4">
                    <LoadingSpinner size="lg" />
                  </div>
                );
              }

              return null;
            })()}


                </div>
              </SidebarInset>
            </div>
          </div>
        </SidebarProvider>
      </div>
    </ProtectedRoute>
  );
}
