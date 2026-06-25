import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";

import { LoadingState } from "@/components/feedback/LoadingState";

export function ProtectedRoute() {
  const { accessToken, isSessionChecked } = useSelector((state) => state.auth);
  const location = useLocation();

  if (!isSessionChecked) {
    return <LoadingState label="Restoring session" />;
  }

  if (!accessToken) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet />;
}

export function PublicOnlyRoute() {
  const { accessToken, isSessionChecked } = useSelector((state) => state.auth);

  if (!isSessionChecked) {
    return <LoadingState label="Restoring session" />;
  }

  if (accessToken) {
    return <Navigate to="/dashboard" replace />;
  }

  return <Outlet />;
}
