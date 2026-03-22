'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { signIn, getUserData } from '@/lib/firebase/auth';
import { getDashboards } from '@/lib/firebase/firestore';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { LoadingSpinner } from '@/components/ui/loading-spinner';
import { Header } from '@/components/layout/header';

function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const justRegistered = searchParams.get('registered') === '1';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const user = await signIn(email, password);
      const userData = await getUserData(user.uid);

      // Admin always goes to dashboard
      if (userData?.role === 'admin') {
        router.push('/dashboard');
        return;
      }

      // For clients, check dashboard types
      if (userData?.role === 'client' && userData.clientId) {
        const dashboards = await getDashboards(userData.clientId);

        // Get unique dashboard types
        const types = new Set(dashboards.map(d => d.type));

        if (types.size > 1) {
          // Multiple types - go to selection page
          router.push('/select-dashboard');
        } else if (types.size === 1) {
          // Single type - go directly to that dashboard
          const dashboardType = Array.from(types)[0];
          if (dashboardType === 'website-development') {
            router.push('/dashboard/website');
          } else {
            router.push('/dashboard');
          }
        } else {
          // No dashboards found
          router.push('/dashboard');
        }
      } else {
        router.push('/dashboard');
      }
      // Keep loading state active during navigation
    } catch (err: any) {
      setError(err.message || 'Failed to sign in');
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col min-h-screen px-5">
      <Header showLogout={false} />
      <div className="flex flex-1 items-center justify-center bg-background">
        <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle>Sign In</CardTitle>
          <CardDescription>Enter your credentials to access the dashboard</CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-4">
            {justRegistered && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-none text-sm">
                Account created. Sign in with your email and password. If you still cannot access the
                dashboard, your profile may need to be added in Firestore by an admin.
              </div>
            )}
            {error && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-700 rounded-none text-sm">
                {error}
              </div>
            )}
            <div>
              <label htmlFor="email" className="block text-sm font-medium mb-1">
                Email
              </label>
              <input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full px-3 py-2 border rounded-none"
              />
            </div>
            <div>
              <label htmlFor="password" className="block text-sm font-medium mb-1">
                Password
              </label>
              <input
                id="password"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full px-3 py-2 border rounded-none"
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? (
                <div className="flex items-center gap-2">
                  <LoadingSpinner size="sm" className="border-white border-t-transparent" />
                  <span>Signing in...</span>
                </div>
              ) : (
                'Sign In'
              )}
            </Button>
            <p className="text-center text-sm text-muted-foreground">
              Need an account?{' '}
              <Link href="/signup" className="text-foreground underline underline-offset-4">
                Sign up
              </Link>
            </p>
          </form>
        </CardContent>
      </Card>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-col min-h-screen px-5">
          <Header showLogout={false} />
          <div className="flex flex-1 items-center justify-center bg-background">
            <LoadingSpinner />
          </div>
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}

