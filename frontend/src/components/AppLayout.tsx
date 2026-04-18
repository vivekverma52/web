import { ReactNode, useMemo } from "react";
import { useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { SidebarProvider } from "@/components/ui/sidebar";
import AppSidebar, { NavItem } from "./AppSidebar";
import AppHeader from "./AppHeader";
import { getUserPermissions } from "@/lib/auth";
import { FEATURE_FLAGS } from "@/config/featureFlags";
import {
  Crosshair,
  BarChart3,
  Bell,
  FileAudio,
  Radio,
  MapPin,
  Users,
  LogIn,
  Network,
  UserCircle
} from "lucide-react";

/**
 * Nav items use translation keys (not raw strings).
 * The `title` field maps to a key in the `navigation` namespace.
 * AppSidebar calls t(item.title, { ns: 'navigation' }) to render the label.
 */
const allNavItems: NavItem[] = [
  ...(FEATURE_FLAGS.pages.turretLocation ? [{ title: "turretLocation",   url: "/turret-location",             icon: MapPin }] : []),
  { title: "dashboard",        url: "/dashboard",                   icon: Crosshair },
  { title: "turretManagement", url: "/analytics",                   icon: BarChart3 },
  { title: "loginLogoutAudit", url: "/reports/login-logout-audit",  icon: LogIn },
  { title: "turretCallAudit",  url: "/reports/call-audit",          icon: FileAudio },
  { title: "turretDisconnect", url: "/reports/turret-disconnect",   icon: Radio },
  { title: "hostConfigDetails",url: "/host-config",                 icon: Network },
  { title: "userManagement",   url: "/user-management",             icon: Users },
  ...(FEATURE_FLAGS.pages.deals ? [{ title: "dealDashboard",    url: "/alerts",                      icon: Bell }] : []),
  { title: "profile",          url: "/profile",                     icon: UserCircle },
];

interface AppLayoutProps {
  children: ReactNode;
}

const AppLayout = ({ children }: AppLayoutProps) => {
  const location = useLocation();
  const permissions = getUserPermissions();
  const { t } = useTranslation("navigation");

  const navItems = useMemo(
    () => allNavItems.filter((item) => permissions.includes(item.url)),
    [permissions]
  );

  const currentNav = useMemo(
    () => allNavItems.find((item) => item.url === location.pathname),
    [location.pathname]
  );

  // Resolve human-readable title through i18n
  const currentTitle = currentNav
    ? t(`navigation:${currentNav.title}`, currentNav.title)
    : t("navigation:dashboard", "Dashboard");
  const CurrentIcon = currentNav?.icon;

  return (
    <SidebarProvider>
      <div className="min-h-screen flex w-full bg-background">
        <AppSidebar items={navItems} />
        <div className="flex-1 flex flex-col">
          <AppHeader title={currentTitle} icon={CurrentIcon} />
          <main className="flex-1 overflow-auto">{children}</main>
        </div>
      </div>
    </SidebarProvider>
  );
};

export default AppLayout;
