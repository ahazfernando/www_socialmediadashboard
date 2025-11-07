'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { onAuthChange, getUserData } from '@/lib/firebase/auth';
import type { User } from '@/lib/types/firestore';
import type { User as FirebaseUser } from 'firebase/auth';
import { LoadingSpinner } from '@/components/ui/loading-spinner';

interface ProtectedRouteProps {
  children: React.ReactNode;
  allowedRoles?: ('admin' | 'client')[];
}

export function ProtectedRoute({ children, allowedRoles }: ProtectedRouteProps) {
  const [loading, setLoading] = useState(true);
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userData, setUserData] = useState<User | null>(null);
  const router = useRouter();

  useEffect(() => {
    const unsubscribe = onAuthChange(async (firebaseUser) => {
      if (!firebaseUser) {
        router.push('/login');
        return;
      }

      const data = await getUserData(firebaseUser.uid);
      if (!data) {
        router.push('/login');
        return;
      }

      if (allowedRoles && !allowedRoles.includes(data.role)) {
        router.push('/unauthorized');
        return;
      }

      setUser(firebaseUser);
      setUserData(data);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [router, allowedRoles]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <LoadingSpinner />
      </div>
    );
  }

  if (!user || !userData) {
    return null;
  }

  return <>{children}</>;
}

