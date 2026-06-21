import { ToastHost } from "@/components/feedback/ToastHost";
import { ThemeSync } from "@/components/layout/ThemeSync";
import { AppRoutes } from "@/routes/AppRoutes";

export function App() {
  return (
    <>
      <ThemeSync />
      <AppRoutes />
      <ToastHost />
    </>
  );
}
