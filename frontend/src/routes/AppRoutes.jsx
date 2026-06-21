import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router-dom";

import { LoadingState } from "@/components/feedback/LoadingState";
import { AppShell } from "@/components/layout/AppShell";
import { ProtectedRoute, PublicOnlyRoute } from "@/features/auth/AuthRouteGuards";

const ForgotPasswordPage = lazy(() =>
  import("@/features/auth/ForgotPasswordPage").then((module) => ({
    default: module.ForgotPasswordPage,
  }))
);
const SignInPage = lazy(() =>
  import("@/features/auth/SignInPage").then((module) => ({
    default: module.SignInPage,
  }))
);
const SignUpPage = lazy(() =>
  import("@/features/auth/SignUpPage").then((module) => ({
    default: module.SignUpPage,
  }))
);

const CustomersPage = lazy(() =>
  import("@/features/customers/CustomersPage").then((module) => ({
    default: module.CustomersPage,
  }))
);
const DashboardPage = lazy(() =>
  import("@/features/dashboard/DashboardPage").then((module) => ({
    default: module.DashboardPage,
  }))
);
const OrderCreatePage = lazy(() =>
  import("@/features/orders/OrderCreatePage").then((module) => ({
    default: module.OrderCreatePage,
  }))
);
const OrderDetailsPage = lazy(() =>
  import("@/features/orders/OrderDetailsPage").then((module) => ({
    default: module.OrderDetailsPage,
  }))
);
const OrdersPage = lazy(() =>
  import("@/features/orders/OrdersPage").then((module) => ({
    default: module.OrdersPage,
  }))
);
const ProductsPage = lazy(() =>
  import("@/features/products/ProductsPage").then((module) => ({
    default: module.ProductsPage,
  }))
);

function NotFoundPage() {
  return (
    <main className="page">
      <h1>Page not found</h1>
    </main>
  );
}

export function AppRoutes() {
  return (
    <Suspense fallback={<LoadingState label="Loading page" />}>
      <Routes>
        <Route element={<PublicOnlyRoute />}>
          <Route path="login" element={<SignInPage />} />
          <Route path="signup" element={<SignUpPage />} />
          <Route path="forgot-password" element={<ForgotPasswordPage />} />
        </Route>
        <Route element={<ProtectedRoute />}>
          <Route element={<AppShell />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="products" element={<ProductsPage />} />
            <Route path="customers" element={<CustomersPage />} />
            <Route path="orders" element={<OrdersPage />} />
            <Route path="orders/new" element={<OrderCreatePage />} />
            <Route path="orders/:id" element={<OrderDetailsPage />} />
          </Route>
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
