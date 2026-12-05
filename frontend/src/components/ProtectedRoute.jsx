import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function ProtectedRoute({ children }) {
  const { isAuthenticated } = useAuth();
  const location = useLocation();
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location.pathname }} replace />;
  }
  return children;
}

export function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();
  const standaloneAdmin = import.meta.env.VITE_APP_MODE === 'admin';
  const adminLoginPath = standaloneAdmin ? '/login' : '/admin/login';
  if (!isAuthenticated) {
    return <Navigate to={adminLoginPath} state={{ from: location.pathname }} replace />;
  }
  if (!isAdmin) {
    return <Navigate to={adminLoginPath} replace />;
  }
  return children;
}
