/**
 * i18n Configuration
 * Defines supported languages, defaults, and storage keys.
 */

export const SUPPORTED_LANGUAGES = [
  { code: "fr", label: "Français", flag: "🇫🇷" },
  { code: "en", label: "English", flag: "🇬🇧" },
] as const;

export type SupportedLanguage = (typeof SUPPORTED_LANGUAGES)[number]["code"];

export const DEFAULT_LANGUAGE: SupportedLanguage = "fr";
export const FALLBACK_LANGUAGE: SupportedLanguage = "en";
export const LANGUAGE_STORAGE_KEY = "turret-app-language";

/**
 * All i18n namespaces. Each namespace maps to a JSON file per locale.
 * Namespaces are organized by feature/domain for clean separation.
 */
export const NAMESPACES = [
  "common",
  "auth",
  "navigation",
  "dashboard",
  "turret",
  "device",
  "user",
  "role",
  "permission",
  "hostConfig",
  "reports",
  "map",
  "errors",
  "validation",
] as const;

export type Namespace = (typeof NAMESPACES)[number];
