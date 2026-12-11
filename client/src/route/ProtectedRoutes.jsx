import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";

// allowedRoles is optional — if omitted, any logged-in user can access
const ProtectedRoutes = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();

  if (loading) {
    return <div className="flex justify-center items-center h-screen">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />; // logged in, but wrong role
  }

  return children;
};

export default ProtectedRoutes;
