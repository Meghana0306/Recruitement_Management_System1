import { useContext } from "react";
import { Navigate } from "react-router-dom";
import { AuthContext } from "../context/AuthContext";

const ProtectedRoute = ({ children, allowedRoles = [] }) => {

  const { user, loading } = useContext(AuthContext);

  if (loading) {
    return <div className="p-10">Loading...</div>;
  }

  if (!user) {
    return <Navigate to="/login" />;
  }

  if (allowedRoles.length > 0 && !allowedRoles.includes(user.role)) {
    const redirectPath =
      user.role === "admin"
        ? "/admin"
        : user.role === "recruiter"
        ? "/recruiter"
        : "/candidate";
    return <Navigate to={redirectPath} replace />;
  }

  return children;
};

export default ProtectedRoute;
