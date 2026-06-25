import { CircleUserRound, LogOut, Moon, Sun } from "lucide-react";
import { useDispatch, useSelector } from "react-redux";

import { inventoryApi, useLogoutSessionMutation } from "@/api/inventoryApi";
import { IconButton } from "@/components/common/IconButton";
import { logout } from "@/store/authSlice";
import { toggleTheme } from "@/store/uiSlice";
import styles from "@/components/layout/Topbar.module.scss";

export function Topbar() {
  const dispatch = useDispatch();
  const user = useSelector((state) => state.auth.user);
  const theme = useSelector((state) => state.ui.theme);
  const [logoutSession] = useLogoutSessionMutation();
  const ThemeIcon = theme === "dark" ? Sun : Moon;

  async function handleLogout() {
    try {
      await logoutSession().unwrap();
    } catch {
      // Local logout should still complete if the server session has expired.
    }
    dispatch(logout());
    dispatch(inventoryApi.util.resetApiState());
  }

  return (
    <header className={styles.root}>
      <div className={styles.title}>
        <span>Inventory Management System</span>
      </div>
      <div className={styles.actions}>
        <IconButton
          label="Toggle color theme"
          tooltip={theme === "dark" ? "Light mode" : "Dark mode"}
          icon={ThemeIcon}
          onClick={() => dispatch(toggleTheme())}
        />
        <div className={styles.user}>
          <CircleUserRound size={20} aria-hidden="true" />
          <div>
            <strong>{user?.full_name ?? "Admin"}</strong>
            <span>{user?.role?.replace("_", " ") ?? "Store owner"}</span>
          </div>
        </div>
        <IconButton
          label="Sign out"
          tooltip="Sign out"
          icon={LogOut}
          onClick={handleLogout}
        />
      </div>
    </header>
  );
}
