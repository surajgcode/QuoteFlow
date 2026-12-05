import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export function ProtectedRoute() {
  const { session, loading } = useAuth();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-light-surface">
        <div className="flex flex-col items-center gap-3 text-light-primary">
          <span className="material-symbols-outlined !text-[40px] animate-spin">refresh</span>
          <p className="font-body text-body-md text-light-on-surface-variant">Loading QuoteFlow…</p>
        </div>
      </div>
    );
  }

  return session ? <Outlet /> : <Navigate to="/login" replace />;
}
