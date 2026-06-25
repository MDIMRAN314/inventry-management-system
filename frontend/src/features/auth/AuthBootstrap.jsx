import { useEffect } from "react";
import { useDispatch } from "react-redux";

import { useRefreshSessionMutation } from "@/api/inventoryApi";
import { logout, markSessionChecked, setCredentials } from "@/store/authSlice";

const LEGACY_AUTH_STORAGE_KEY = "inventory-auth";
let sessionRestorePromise = null;

function clearLegacyAuthStorage() {
  if (typeof window === "undefined") {
    return;
  }

  try {
    window.localStorage.removeItem(LEGACY_AUTH_STORAGE_KEY);
  } catch {
    // Ignore blocked storage access; the app no longer depends on it.
  }
}

function restoreSessionOnce(refreshSession) {
  if (!sessionRestorePromise) {
    sessionRestorePromise = refreshSession()
      .unwrap()
      .finally(() => {
        sessionRestorePromise = null;
      });
  }

  return sessionRestorePromise;
}

export function AuthBootstrap({ children }) {
  const dispatch = useDispatch();
  const [refreshSession] = useRefreshSessionMutation();

  useEffect(() => {
    let isMounted = true;

    clearLegacyAuthStorage();

    restoreSessionOnce(refreshSession)
      .then((session) => {
        if (isMounted) {
          dispatch(setCredentials(session));
        }
      })
      .catch(() => {
        if (isMounted) {
          dispatch(logout());
        }
      })
      .finally(() => {
        if (isMounted) {
          dispatch(markSessionChecked());
        }
      });

    return () => {
      isMounted = false;
    };
  }, [dispatch, refreshSession]);

  return children;
}
