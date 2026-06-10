import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/store/auth.store';
import { PageLoader } from '@/components/shared/PageLoader';
import type { Role } from '@/lib/constants';

interface ProtectedRouteProps {
  /** If supplied, only users with one of these roles may access the route. */
  allowedRoles?: Role[];
}

/**
 * Wraps protected routes:
 *   1. Shows a loader while the session is being restored.
 *   2. Redirects unauthenticated users to /login.
 *   3. Optionally restricts by role (shows 403 placeholder if insufficient).
 */
export function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const { isAuthenticated, isInitializing, user } = useAuthStore();
  const location = useLocation();

  if (isInitializing) return <PageLoader />;

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return (
      <div className="flex h-screen items-center justify-center">
        <div className="text-center">
          <p className="text-5xl font-bold text-slate-300">403</p>
          <p className="mt-2 text-muted-foreground">
            You don&apos;t have permission to access this page.
          </p>
        </div>
      </div>
    );
  }

  return <Outlet />;
}
