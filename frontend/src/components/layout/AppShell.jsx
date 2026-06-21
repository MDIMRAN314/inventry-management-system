import { Outlet } from "react-router-dom";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import { useGetMeQuery } from "@/api/inventoryApi";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { logout, setCurrentUser } from "@/store/authSlice";
import styles from "@/components/layout/AppShell.module.scss";

export function AppShell() {
  const dispatch = useDispatch();
  const accessToken = useSelector((state) => state.auth.accessToken);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const { data: currentUser, isError } = useGetMeQuery(undefined, {
    skip: !accessToken,
  });

  useEffect(() => {
    if (currentUser) {
      dispatch(setCurrentUser(currentUser));
    }
  }, [currentUser, dispatch]);

  useEffect(() => {
    if (isError) {
      dispatch(logout());
    }
  }, [dispatch, isError]);

  return (
    <div
      className={`${styles.root} ${isSidebarCollapsed ? styles.collapsed : ""}`}
    >
      <Sidebar
        isCollapsed={isSidebarCollapsed}
        onToggleCollapse={() => setIsSidebarCollapsed((current) => !current)}
      />
      <div className={styles.main}>
        <Topbar />
        <div className={styles.content}>
          <Outlet />
        </div>
      </div>
    </div>
  );
}
