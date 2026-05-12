import { Navigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';

// page prop varsa can(page, 'view') kontrolü yapar; yoksa sadece isAuthenticated bakar
export default function ProtectedRoute({ children, page }) {
  const { isAuthenticated, can } = useAuth();
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (page && !can(page, 'view')) return <Navigate to="/" replace />;
  return children;
}
