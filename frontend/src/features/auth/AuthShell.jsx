import {
  BarChart3,
  Boxes,
  Moon,
  PackageCheck,
  ReceiptText,
  Sun,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import { toggleTheme } from "@/store/uiSlice";
import styles from "@/features/auth/AuthShell.module.scss";

const slides = [
  {
    title: "Inventory",
    icon: Boxes,
    stats: [
      ["Products", "1,248"],
      ["Low stock", "12"],
      ["Orders", "142"],
    ],
  },
  {
    title: "Orders",
    icon: ReceiptText,
    stats: [
      ["Created", "86"],
      ["Revenue", "$84k"],
      ["Today", "18"],
    ],
  },
  {
    title: "Stock",
    icon: PackageCheck,
    stats: [
      ["Available", "97%"],
      ["Reserved", "34"],
      ["Alerts", "5"],
    ],
  },
];

export function AuthShell({ children }) {
  const dispatch = useDispatch();
  const theme = useSelector((state) => state.ui.theme);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeSlide = slides[activeIndex];
  const Icon = activeSlide.icon;
  const ThemeIcon = theme === "dark" ? Sun : Moon;

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % slides.length);
    }, 4500);

    return () => window.clearInterval(intervalId);
  }, []);

  return (
    <main className={styles.root}>
      <section className={styles.card}>
        <aside className={styles.visualPanel} aria-label="Inventory overview">
          <div className={styles.visualHeader}>
            <div className={styles.logoMark}>
              <Boxes size={18} aria-hidden="true" />
            </div>
            <strong>Inventory</strong>
          </div>

          <div className={styles.visualBoard}>
            <div className={styles.boardHeader}>
              <span>{activeSlide.title}</span>
              <Icon size={20} aria-hidden="true" />
            </div>
            <div className={styles.metrics}>
              {activeSlide.stats.map(([label, value]) => (
                <div key={label} className={styles.metricCard}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>
            <div className={styles.chart}>
              <BarChart3 size={22} aria-hidden="true" />
              <div />
              <div />
              <div />
            </div>
          </div>

          <div className={styles.dots} aria-hidden="true">
            {slides.map((slide, index) => (
              <span
                key={slide.title}
                className={index === activeIndex ? styles.activeDot : ""}
              />
            ))}
          </div>
        </aside>

        <section className={styles.formPanel}>
          <button
            type="button"
            className={styles.themeButton}
            aria-label="Toggle color theme"
            onClick={() => dispatch(toggleTheme())}
          >
            <ThemeIcon size={16} aria-hidden="true" />
            <span>{theme === "dark" ? "Light" : "Dark"}</span>
          </button>
          {children}
        </section>
      </section>
    </main>
  );
}
