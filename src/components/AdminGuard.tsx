import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Loader2 } from 'lucide-react';

export default function AdminGuard() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#fbf8ef] dark:bg-[#100e0a]" role="status" aria-label="Checking admin access">
        <Loader2 className="h-8 w-8 animate-spin text-amber-700 dark:text-amber-300" />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }

  if (user.role === 'admin') {
    return <Outlet />;
  }

  // Maintainers review submissions and edit/delete listings. Their landing
  // page (/admin) and every other /admin/* route redirect to submissions.
  if (user.role === 'maintainer') {
    const pathname = location.pathname.replace(/\/+$/, '') || '/';
    if (pathname === '/admin/submissions' || pathname === '/admin/listings') {
      return <Outlet />;
    }
    return <Navigate to="/admin/submissions" replace />;
  }

  return <Navigate to="/" replace />;
}
