import { ToastHost } from "@/components/feedback/ToastHost";
import { ThemeSync } from "@/components/layout/ThemeSync";
import { AuthBootstrap } from "@/features/auth/AuthBootstrap";
import { AppRoutes } from "@/routes/AppRoutes";

export function App() {
  return (
    <>
      <ThemeSync />
      <AuthBootstrap>
        <AppRoutes />
      </AuthBootstrap>
      <ToastHost />
    </>
  );
}
