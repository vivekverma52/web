/**
 * LanguageSwitcher
 *
 * Enterprise language switcher component using shadcn/ui DropdownMenu.
 * - Displays current language flag + code
 * - Persists selection to localStorage via i18next LanguageDetector
 * - Triggers full UI re-render through react-i18next context
 *
 * Usage:
 *   <LanguageSwitcher />                  // default: icon + code
 *   <LanguageSwitcher showLabel />        // show full language name
 */

import { useTranslation } from "react-i18next";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from "@/i18n/config";
import { FEATURE_FLAGS } from "@/config/featureFlags";
import { Globe } from "lucide-react";

const ACTIVE_LANGUAGES = SUPPORTED_LANGUAGES.filter(
  (l) => l.code !== "fr" || FEATURE_FLAGS.i18n.french
);

interface LanguageSwitcherProps {
  showLabel?: boolean;
}

const LanguageSwitcher = ({ showLabel = false }: LanguageSwitcherProps) => {
  const { i18n } = useTranslation();

  const currentLang = ACTIVE_LANGUAGES.find(
    (l) => l.code === i18n.language
  ) ?? ACTIVE_LANGUAGES[0];

  const handleChange = (code: SupportedLanguage) => {
    i18n.changeLanguage(code);
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="gap-2 text-muted-foreground hover:text-foreground"
          aria-label="Changer la langue / Change language"
        >
          <Globe className="h-4 w-4" />
          <span className="text-sm font-medium">
            {currentLang.flag} {showLabel ? currentLang.label : currentLang.code.toUpperCase()}
          </span>
        </Button>
      </DropdownMenuTrigger>

      <DropdownMenuContent align="end" className="w-40">
        {ACTIVE_LANGUAGES.map((lang) => (
          <DropdownMenuItem
            key={lang.code}
            onClick={() => handleChange(lang.code)}
            className={`gap-3 cursor-pointer ${
              i18n.language === lang.code
                ? "bg-primary/10 text-primary font-medium"
                : ""
            }`}
          >
            <span>{lang.flag}</span>
            <span>{lang.label}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

export default LanguageSwitcher;
