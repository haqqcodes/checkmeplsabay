import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { fetchCurrentUser } from "../api/auth";
import { getStoredToken } from "../api/httpClient";

function ProtectedRoute({ children, allowedRole }) {
  const [loading, setLoading] = useState(true);
  const [redirectTo, setRedirectTo] = useState(null);

  useEffect(() => {
    const checkAccess = async () => {
      const token = getStoredToken();

      if (!token) {
        setRedirectTo("/login");
        setLoading(false);
        return;
      }

      try {
        const user = await fetchCurrentUser();

        if (!allowedRole || user.role === allowedRole) {
          setRedirectTo(null);
        } else {
          setRedirectTo("/dashboard");
      }} 
      catch {
        setRedirectTo("/login");
      } finally {
        setLoading(false);
      }
    };

    checkAccess();
  }, [allowedRole]);

  if (loading) {
    return <div style={{ padding: "2rem" }}>Loading...</div>;
  }

  if (redirectTo) {
    return <Navigate to={redirectTo} replace />;
  }

  return children;
}

export default ProtectedRoute;