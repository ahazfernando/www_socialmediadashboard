'use client';

import { useRouter } from 'next/navigation';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Header } from '@/components/layout/header';
import { logout } from '@/lib/firebase/auth';
import { FileUp, Image, MessageSquare, Globe } from 'lucide-react';
import { ProtectedRoute } from '@/components/auth/protected-route';

export default function AdminDashboardPage() {
  const router = useRouter();

  const handleLogout = async () => {
    await logout();
    router.push('/login');
  };

  const navigateTo = (path: string) => {
    router.push(path);
  };

  return (
    <ProtectedRoute allowedRoles={['admin']}>
      <div className="flex flex-col min-h-screen">
        <Header onLogout={handleLogout} showLogout={true} showSidebarTrigger={false} />

        <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
          <div className="w-full max-w-4xl">
            <div className="text-center mb-8">
              <h1 className="text-3xl sm:text-4xl font-bold mb-2">Admin Dashboard</h1>
              <p className="text-muted-foreground">Select an action</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              <Card
                className="cursor-pointer hover:border-primary transition-all hover:shadow-lg"
                onClick={() => navigateTo('/admin/upload')}
              >
                <CardHeader>
                  <div className="flex items-center justify-center mb-4">
                    <div className="rounded-none bg-primary/10 p-6">
                      <FileUp className="size-12 text-primary" />
                    </div>
                  </div>
                  <CardTitle className="text-center text-2xl">Upload Report</CardTitle>
                  <CardDescription className="text-center">
                    Upload weekly performance reports
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card
                className="cursor-pointer hover:border-primary transition-all hover:shadow-lg"
                onClick={() => navigateTo('/admin/manage-images')}
              >
                <CardHeader>
                  <div className="flex items-center justify-center mb-4">
                    <div className="rounded-none bg-primary/10 p-6">
                      <Image className="size-12 text-primary" />
                    </div>
                  </div>
                  <CardTitle className="text-center text-2xl">Manage Images</CardTitle>
                  <CardDescription className="text-center">
                    Manage uploaded post images
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card
                className="cursor-pointer hover:border-primary transition-all hover:shadow-lg mx-2"
                onClick={() => navigateTo('/admin/communications')}
              >
                <CardHeader>
                  <div className="flex items-center justify-center mb-4">
                    <div className="rounded-none bg-primary/10 p-6">
                      <MessageSquare className="size-12 text-primary" />
                    </div>
                  </div>
                  <CardTitle className="text-center text-2xl">Support Tickets</CardTitle>
                  <CardDescription className="text-center">
                    Manage client support requests
                  </CardDescription>
                </CardHeader>
              </Card>

              <Card
                className="cursor-pointer hover:border-primary transition-all hover:shadow-lg"
                onClick={() => navigateTo('/admin/manage-website')}
              >
                <CardHeader>
                  <div className="flex items-center justify-center mb-4">
                    <div className="rounded-none bg-primary/10 p-6">
                      <Globe className="size-12 text-primary" />
                    </div>
                  </div>
                  <CardTitle className="text-center text-2xl">Manage Website</CardTitle>
                  <CardDescription className="text-center">
                    Update website dashboard data
                  </CardDescription>
                </CardHeader>
              </Card>
            </div>
          </div>
        </main>
      </div>
    </ProtectedRoute>
  );
}
