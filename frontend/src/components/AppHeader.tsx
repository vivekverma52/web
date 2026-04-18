import { LucideIcon } from "lucide-react";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { ThemeToggle } from "./ThemeToggle";
import LanguageSwitcher from "./LanguageSwitcher";
import { useTranslation } from "react-i18next";
import { FEATURE_FLAGS } from "@/config/featureFlags";

interface AppHeaderProps {
  title: string;
  icon?: LucideIcon;
}

const AppHeader = ({ title, icon: Icon }: AppHeaderProps) => {
  const { t } = useTranslation('common');
  return (
    <header className="h-14 border-b border-border/50 bg-card/80 backdrop-blur-sm flex items-center px-4 sticky top-0 z-50">
      {/* Mobile sidebar trigger */}
      <div className="md:hidden">
        <SidebarTrigger className="text-primary hover:bg-primary/10" />
      </div>

      {/* Centered title */}
      <div className="flex-1 flex items-center justify-center">
        <div className="flex items-center gap-3">
          {Icon && (
            <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center">
              <Icon className="w-4 h-4 text-primary" />
            </div>
          )}
          <h1 className="font-display text-lg font-bold tracking-wider text-foreground uppercase">{t('common:app.name')}</h1>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-1">
        {FEATURE_FLAGS.i18n.languageSwitcher && FEATURE_FLAGS.i18n.french && <LanguageSwitcher />}
        <ThemeToggle />
      </div>
    </header>
  );
};

export default AppHeader;
