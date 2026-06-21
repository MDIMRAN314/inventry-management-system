import {
  Boxes,
  Home,
  PanelLeftClose,
  PanelLeftOpen,
  ReceiptText,
  Users,
} from "lucide-react";
import { NavLink } from "react-router-dom";

import { IconButton } from "@/components/common/IconButton";
import styles from "@/components/layout/Sidebar.module.scss";

const navItems = [
  { to: "/dashboard", label: "Home", icon: Home },
  { to: "/orders", label: "Orders", icon: ReceiptText },
  { to: "/products", label: "Products", icon: Boxes },
  { to: "/customers", label: "Customers", icon: Users },
];

export function Sidebar({ isCollapsed, onToggleCollapse }) {
  const ToggleIcon = isCollapsed ? PanelLeftOpen : PanelLeftClose;

  return (
    <aside className={`${styles.root} ${isCollapsed ? styles.collapsed : ""}`}>
      <div className={styles.brand}>
        <span className={styles.logo} aria-hidden="true">
          <Boxes size={17} />
        </span>
        <span>Inventory</span>
        <IconButton
          className={styles.collapseButton}
          label={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          tooltip={isCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          icon={ToggleIcon}
          onClick={onToggleCollapse}
        />
      </div>
      <span className={styles.groupLabel}>Main</span>
      <nav className={styles.nav} aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;

          return (
            <NavLink
              key={item.to}
              to={item.to}
              className={({ isActive }) =>
                isActive ? `${styles.link} ${styles.active}` : styles.link
              }
              data-tooltip={item.label}
            >
              <Icon size={18} aria-hidden="true" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>
    </aside>
  );
}
