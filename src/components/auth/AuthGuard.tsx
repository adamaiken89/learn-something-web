import type { ReactNode } from 'react';
import { useAuthStore } from '../../stores/authStore';
import { Button } from '../ui/Button';

interface AuthGuardProps {
  children: ReactNode;
  fallback?: ReactNode;
}

export function AuthGuard({ children, fallback }: AuthGuardProps) {
  const user = useAuthStore((s) => s.user);
  const loading = useAuthStore((s) => s.loading);
  const loginGoogle = useAuthStore((s) => s.loginGoogle);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12 text-gray-400">
        Loading...
      </div>
    );
  }

  if (!user) {
    if (fallback) return <>{fallback}</>;
    return (
      <div className="flex flex-col items-center justify-center py-16 gap-4">
        <p className="text-gray-400">Sign in to access this feature</p>
        <Button onClick={loginGoogle}>Sign in with Google</Button>
      </div>
    );
  }

  return <>{children}</>;
}
