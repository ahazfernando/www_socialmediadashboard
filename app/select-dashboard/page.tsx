'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Image from 'next/image';
import { ProtectedRoute } from '@/components/auth/protected-route';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Header } from '@/components/layout/header';
import { getDashboards } from '@/lib/firebase/firestore';
import { getCurrentUser, getUserData, logout } from '@/lib/firebase/auth';
import type { Dashboard, User, DashboardType } from '@/lib/types/firestore';
import { BarChart3, Globe } from 'lucide-react';

export default function SelectDashboardPage() {
  const [userData, setUserData] = useState<User | null>(null);
  const [dashboards, setDashboards] = useState<(Dashboard & { id: string })[]>([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    const loadData = async () => {
      const user = getCurrentUser();
      if (user) {
        const data = await getUserData(user.uid);
        setUserData(data);

        if (data && data.role === 'client' && data.clientId) {
          const dashboardsList = await getDashboards(data.clientId);
          setDashboards(dashboardsList);

          // Check if user has multiple dashboard types
          const types = new Set(dashboardsList.map(d => d.type));
          if (types.size === 1) {
            // Only one type, redirect directly
            router.push('/dashboard');
          }
        }
      }
      setLoading(false);
    };

    loadData();
  }, [router]);

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const selectDashboardType = (type: DashboardType) => {
    // Store selected dashboard type in sessionStorage
    sessionStorage.setItem('selectedDashboardType', type);

    // Route to appropriate dashboard based on type
    if (type === 'website-development') {
      router.push('/dashboard/website');
    } else {
      router.push('/dashboard');
    }
  };

  // Group dashboards by type
  const dashboardsByType = dashboards.reduce((acc, dashboard) => {
    if (!acc[dashboard.type]) {
      acc[dashboard.type] = [];
    }
    acc[dashboard.type].push(dashboard);
    return acc;
  }, {} as Record<DashboardType, (Dashboard & { id: string })[]>);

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

  return (
    <ProtectedRoute allowedRoles={['client']}>
      <div className="flex flex-col min-h-screen">
        <Header onLogout={handleLogout} showLogout={true} showSidebarTrigger={false} />

        <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
          <div className="w-full max-w-4xl">
            <div className="text-center mb-8">
              <h1 className="text-3xl sm:text-4xl font-bold mb-2">Select Dashboard Type</h1>
              <p className="text-muted-foreground">Choose which dashboard you'd like to view</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {dashboardsByType['marketing'] && (
                <Card
                  className="cursor-pointer hover:border-primary transition-all hover:shadow-lg"
                  onClick={() => selectDashboardType('marketing')}
                >
                  <CardHeader>
                    <div className="flex items-center justify-center mb-4">
                      <div className="rounded-none bg-primary/10 p-6">
                        <BarChart3 className="size-12 text-primary" />
                      </div>
                    </div>
                    <CardTitle className="text-center text-2xl">Marketing Dashboard</CardTitle>
                    <CardDescription className="text-center">
                      View your social media performance metrics
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <p className="text-sm text-muted-foreground text-center">Available platforms:</p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {dashboardsByType['marketing'].map((d) => (
                          <span
                            key={d.id}
                            className="inline-flex items-center rounded-none bg-secondary px-3 py-1 text-xs font-medium"
                          >
                            {d.platform.charAt(0).toUpperCase() + d.platform.slice(1)}
                          </span>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {dashboardsByType['website-development'] && (
                <Card
                  className="cursor-pointer hover:border-primary transition-all hover:shadow-lg"
                  onClick={() => selectDashboardType('website-development')}
                >
                  <CardHeader>
                    <div className="flex items-center justify-center mb-4">
                      <div className="rounded-none bg-primary/10 p-6">
                        <Globe className="size-12 text-primary" />
                      </div>
                    </div>
                    <CardTitle className="text-center text-2xl">Website Development</CardTitle>
                    <CardDescription className="text-center">
                      View your website development progress and metrics
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <p className="text-sm text-muted-foreground text-center">Available projects:</p>
                      <div className="flex flex-wrap justify-center gap-2">
                        {dashboardsByType['website-development'].map((d) => (
                          <span
                            key={d.id}
                            className="inline-flex items-center rounded-none bg-secondary px-3 py-1 text-xs font-medium"
                          >
                            {d.platformPageName}
                          </span>
                        ))}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}
