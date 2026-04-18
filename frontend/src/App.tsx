import { lazy, Suspense, ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate, useLocation } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { ErrorBoundary } from "./components/ErrorBoundary";
import AppLayout from "./components/AppLayout";
import Login from "./pages/Login";
import { hasPermission, isAuthenticated, getUserPermissions } from "./lib/auth";
import { ShieldOff } from "lucide-react";

// Lazy-loaded page components
const Index = lazy(() => import("./pages/Index"));
const Analytics = lazy(() => import("./pages/Analytics"));
const DeviceManagement = lazy(() => import("./pages/DeviceManagement"));
const UserManagement = lazy(() => import("./pages/UserManagement"));
const AuditReport = lazy(() => import("./pages/reports/AuditReport"));
const IPPhoneAuditReport = lazy(() => import("./pages/reports/IPPhoneAuditReport"));
const IPPhoneDisconnectReport = lazy(() => import("./pages/reports/IPPhoneDisconnectReport"));
const TurretDisconnectReport = lazy(() => import("./pages/reports/TurretDisconnectReport"));
const LoginLogoutAuditReport = lazy(() => import("./pages/reports/LoginLogoutAuditReport"));
const TurretLocation = lazy(() => import("./pages/TurretLocation"));
const HostConfigManagement = lazy(() => import("./pages/HostConfigManagement"));
const CRMDealsDashboard = lazy(() => import("./components/CRM"));
const Profile = lazy(() => import("./pages/Profile"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      staleTime: 30 * 1000, // 30 seconds
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 1,
    },
  },
});

// Page loading fallback
const PageLoader = () => (
  <div className="flex items-center justify-center min-h-[400px]">
    <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
  </div>
);

// Access Denied page
const AccessDenied = () => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-col items-center justify-center min-h-[500px] gap-4 p-6">
      <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
        <ShieldOff className="w-8 h-8 text-destructive" />
      </div>
      <h2 className="font-display text-xl font-bold text-foreground tracking-wider">
        {t("errors:accessDenied.title")}
      </h2>
      <p className="text-sm text-muted-foreground text-center max-w-md">
        {t("errors:accessDenied.description")}
      </p>
    </div>
  );
};

// Placeholder pages
const Settings = () => {
  const { t } = useTranslation();
  return (
    <div className="p-6">
      <h2 className="font-display text-2xl font-bold text-foreground tracking-wider">
        {t("errors:settingsComingSoon.title")}
      </h2>
    </div>
  );
};

// Protected route wrapper - checks if user has permission for the given path
const ProtectedRoute = ({ permission, children }: { permission: string; children: ReactNode }) => {
  if (!isAuthenticated()) {
    return <Navigate to="/" replace />;
  }
  if (!hasPermission(permission)) {
    return <AccessDenied />;
  }
  return <>{children}</>;
};

// Auth guard - redirects to login if not authenticated
const AuthGuard = ({ children }: { children: ReactNode }) => {
  const location = useLocation();
  const permissions = getUserPermissions();

  if (!isAuthenticated()) {
    return <Navigate to="/" replace />;
  }

  // Redirect to first permitted page if on the wildcard root
  if (location.pathname === "/" && permissions.length > 0) {
    return <Navigate to={permissions[0]} replace />;
  }

  return <>{children}</>;
};

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter basename="/myapp">
          <Routes>
            <Route path="/" element={<Login />} />
            <Route
              path="/*"
              element={
                <AuthGuard>
                  <AppLayout>
                    <ErrorBoundary>
                      <Suspense fallback={<PageLoader />}>
                        <Routes>
                          <Route path="/turret-location" element={<ProtectedRoute permission="/turret-location"><TurretLocation /></ProtectedRoute>} />
                          <Route path="/dashboard" element={<ProtectedRoute permission="/dashboard"><Index /></ProtectedRoute>} />
                          <Route path="/analytics" element={<ProtectedRoute permission="/analytics"><Analytics /></ProtectedRoute>} />
                          <Route path="/devices" element={<ProtectedRoute permission="/devices"><DeviceManagement /></ProtectedRoute>} />
                          <Route path="/host-config" element={<ProtectedRoute permission="/host-config"><HostConfigManagement /></ProtectedRoute>} />
                          <Route path="/user-management" element={<ProtectedRoute permission="/user-management"><UserManagement /></ProtectedRoute>} />
                          <Route path="/reports/login-logout-audit" element={<ProtectedRoute permission="/reports/login-logout-audit"><LoginLogoutAuditReport /></ProtectedRoute>} />
                          <Route path="/reports/call-audit" element={<ProtectedRoute permission="/reports/call-audit"><AuditReport /></ProtectedRoute>} />
                          <Route path="/reports/ip-phone-audit" element={<ProtectedRoute permission="/reports/ip-phone-audit"><IPPhoneAuditReport /></ProtectedRoute>} />
                          <Route path="/reports/ip-phone-disconnect" element={<ProtectedRoute permission="/reports/ip-phone-disconnect"><IPPhoneDisconnectReport /></ProtectedRoute>} />
                          <Route path="/reports/turret-disconnect" element={<ProtectedRoute permission="/reports/turret-disconnect"><TurretDisconnectReport /></ProtectedRoute>} />
                          <Route path="/alerts" element={<ProtectedRoute permission="/alerts"><CRMDealsDashboard /></ProtectedRoute>} />
                          <Route path="/profile" element={<ProtectedRoute permission="/profile"><Profile /></ProtectedRoute>} />
                          <Route path="/settings" element={<ProtectedRoute permission="/settings"><Settings /></ProtectedRoute>} />
                          <Route path="*" element={<NotFound />} />
                        </Routes>
                      </Suspense>
                    </ErrorBoundary>
                  </AppLayout>
                </AuthGuard>
              }
            />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
