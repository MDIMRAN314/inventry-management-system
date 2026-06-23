import {
  AlertTriangle,
  BarChart3,
  Boxes,
  CheckCircle2,
  Moon,
  PackageCheck,
  ReceiptText,
  ShoppingCart,
  Sun,
} from "lucide-react";
import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import { toggleTheme } from "@/store/uiSlice";
import styles from "@/features/auth/AuthShell.module.scss";

const slides = [
  {
    title: "Inventory",
    subtitle: "Live stock position",
    icon: Boxes,
    stats: [
      ["Products", "1,248"],
      ["Low stock", "12"],
      ["Orders", "142"],
    ],
    healthLabel: "Stock accuracy",
    health: "97%",
    progress: 97,
    bars: [44, 72, 58, 86, 63],
    activityIcon: CheckCircle2,
    activityTitle: "Cycle count completed",
    activityMeta: "Warehouse A updated 18 shelves",
    queue: [
      {
        name: "Mechanical keyboard",
        meta: "Reorder review",
        value: "1 left",
        tone: "warning",
      },
      {
        name: "USB-C dock",
        meta: "Reserved order",
        value: "8 pcs",
        tone: "info",
      },
    ],
  },
  {
    title: "Orders",
    subtitle: "Fulfillment queue",
    icon: ReceiptText,
    stats: [
      ["Created", "86"],
      ["Revenue", "$84k"],
      ["Today", "18"],
    ],
    healthLabel: "On-time dispatch",
    health: "91%",
    progress: 91,
    bars: [56, 62, 75, 68, 89],
    activityIcon: ShoppingCart,
    activityTitle: "18 orders created today",
    activityMeta: "7 awaiting packing, 11 ready",
    queue: [
      {
        name: "ORD-1042",
        meta: "Awaiting pick list",
        value: "$1,240",
        tone: "info",
      },
      {
        name: "ORD-1038",
        meta: "Ready to ship",
        value: "$680",
        tone: "success",
      },
    ],
  },
  {
    title: "Stock",
    subtitle: "Inventory risk control",
    icon: PackageCheck,
    stats: [
      ["Available", "97%"],
      ["Reserved", "34"],
      ["Alerts", "5"],
    ],
    healthLabel: "Risk coverage",
    health: "84%",
    progress: 84,
    bars: [38, 51, 78, 65, 82],
    activityIcon: AlertTriangle,
    activityTitle: "5 items need attention",
    activityMeta: "Reorder levels reached",
    queue: [
      {
        name: "Barcode scanner",
        meta: "Below reorder level",
        value: "3 left",
        tone: "warning",
      },
      {
        name: "Thermal labels",
        meta: "Supplier confirmed",
        value: "2 days",
        tone: "success",
      },
    ],
  },
];

export function AuthShell({ children }) {
  const dispatch = useDispatch();
  const theme = useSelector((state) => state.ui.theme);
  const [activeIndex, setActiveIndex] = useState(0);
  const activeSlide = slides[activeIndex];
  const Icon = activeSlide.icon;
  const ActivityIcon = activeSlide.activityIcon;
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
              <div>
                <span>{activeSlide.title}</span>
                <small>{activeSlide.subtitle}</small>
              </div>
              <span className={styles.boardIcon}>
                <Icon size={20} aria-hidden="true" />
              </span>
            </div>

            <div className={styles.metrics}>
              {activeSlide.stats.map(([label, value]) => (
                <div key={label} className={styles.metricCard}>
                  <span>{label}</span>
                  <strong>{value}</strong>
                </div>
              ))}
            </div>

            <div className={styles.insightGrid}>
              <div className={styles.chartCard}>
                <div className={styles.chartHeader}>
                  <span>Movement</span>
                  <strong>Last 5 days</strong>
                </div>
                <div className={styles.chart}>
                  <BarChart3 size={22} aria-hidden="true" />
                  {activeSlide.bars.map((height, index) => (
                    <div
                      key={`${activeSlide.title}-${height}-${index}`}
                      style={{ "--bar-height": `${height}%` }}
                    />
                  ))}
                </div>
              </div>

              <div className={styles.sideStack}>
                <div className={styles.healthCard}>
                  <div>
                    <span>{activeSlide.healthLabel}</span>
                    <strong>{activeSlide.health}</strong>
                  </div>
                  <div className={styles.progressTrack}>
                    <span
                      style={{
                        "--progress-width": `${activeSlide.progress}%`,
                      }}
                    />
                  </div>
                </div>

                <div className={styles.activityCard}>
                  <span className={styles.activityIcon}>
                    <ActivityIcon size={18} aria-hidden="true" />
                  </span>
                  <div>
                    <strong>{activeSlide.activityTitle}</strong>
                    <span>{activeSlide.activityMeta}</span>
                  </div>
                </div>
              </div>
            </div>

            <div className={styles.queueList}>
              {activeSlide.queue.map((item) => (
                <div
                  key={item.name}
                  className={`${styles.queueItem} ${styles[item.tone]}`}
                >
                  <div>
                    <strong>{item.name}</strong>
                    <span>{item.meta}</span>
                  </div>
                  <b>{item.value}</b>
                </div>
              ))}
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
