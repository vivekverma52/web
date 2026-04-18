import { useCallback, useMemo } from "react";
import { LucideIcon, LogOut } from "lucide-react";
import { NavLink } from "@/components/NavLink";
import { logout } from "@/lib/auth";
import { useLocation, useNavigate } from "react-router-dom";
import { useTranslation } from "react-i18next";
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarTrigger,
  SidebarFooter,
  useSidebar,
} from "@/components/ui/sidebar";

export interface NavItem {
  title: string;
  url: string;
  icon: LucideIcon;
}

interface AppSidebarProps {
  items: NavItem[];
}

const AppSidebar = ({ items }: AppSidebarProps) => {
  const sidebar = useSidebar();
  const collapsed = sidebar?.state === "collapsed";
  const isMobile = sidebar?.isMobile;
  const location = useLocation();
  const navigate = useNavigate();
  const currentPath = location.pathname;

  const { t } = useTranslation("navigation");
  const { t: ta } = useTranslation("auth");

  const isActive = useCallback((path: string) => currentPath === path, [currentPath]);

  // On mobile, always show text (sidebar opens as sheet)
  const showText = useMemo(() => isMobile || !collapsed, [isMobile, collapsed]);

  const handleLogout = useCallback(async () => {
    await logout();
    navigate("/");
  }, [navigate]);

  return (
    <Sidebar
      className="bg-card border-r border-border/50"
      collapsible="icon"
    >
      {/* Desktop sidebar trigger - hidden on mobile */}
      <div className="hidden md:block p-3 border-b border-border/50">
        <SidebarTrigger className="text-primary hover:bg-primary/10" />
      </div>

      <SidebarContent className="py-4">
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.url)}
                    className={`mx-2 rounded-lg transition-all duration-200 ${
                      isActive(item.url)
                        ? "bg-primary/20 text-primary glow-cyan"
                        : "text-muted-foreground hover:text-foreground hover:bg-secondary/50"
                    }`}
                  >
                    <NavLink
                      to={item.url}
                      end
                      className="flex items-center gap-3 px-3 py-2.5"
                      activeClassName="text-primary"
                    >
                      <item.icon className="w-5 h-5 shrink-0" />
                      {showText && (
                        <span className="font-display text-sm tracking-wider">
                          {t(`navigation:${item.title}`, item.title)}
                        </span>
                      )}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      
      <SidebarFooter className="border-t border-border/50 p-2">
        <SidebarMenu>
          <SidebarMenuItem>
              {/* {showText && (
          <div className="px-4 py-3 flex flex-col items-center gap-2">
            <img
              src={`${import.meta.env.BASE_URL}logoexato0.png`}
              alt="Exato Logo"
              className="w-8 h-8"
            />
            <span className="text-sm font-semibold text-foreground/80">
              Powered by{" "}
              <a
                // href="https://exato.ai"
                // target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:text-primary/80 transition-colors"
              >
                exato.ai
              </a>
            </span>
          </div>
        )} */}
            <SidebarMenuButton
              onClick={handleLogout}
              className="mx-2 rounded-lg transition-all duration-200 text-muted-foreground hover:text-destructive hover:bg-destructive/10"
            >
              <div className="flex items-center gap-3">
                <LogOut className="w-5 h-5 shrink-0" />
                {showText && (
                  <span className="font-display text-sm tracking-wider">
                    {ta("auth:logout.label", "Logout")}
                  </span>
                )}
              </div>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};

export default AppSidebar;
