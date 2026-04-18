/**
 * i18n Initialization — Enterprise i18n Architecture
 *
 * Strategy:
 *  - Bundled resources (no HTTP backend) for full offline support
 *  - French (fr) as primary language, English (en) as fallback
 *  - Language auto-detected from localStorage → browser navigator
 *  - Synchronous init (resources are bundled) — no Suspense needed
 *  - 14 domain namespaces for clean separation of concerns
 */

import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import LanguageDetector from "i18next-browser-languagedetector";

// ─── French translations ───────────────────────────────────────────────────
import frCommon from "./locales/fr/common.json";
import frAuth from "./locales/fr/auth.json";
import frNavigation from "./locales/fr/navigation.json";
import frDashboard from "./locales/fr/dashboard.json";
import frTurret from "./locales/fr/turret.json";
import frDevice from "./locales/fr/device.json";
import frUser from "./locales/fr/user.json";
import frRole from "./locales/fr/role.json";
import frPermission from "./locales/fr/permission.json";
import frHostConfig from "./locales/fr/hostConfig.json";
import frReports from "./locales/fr/reports.json";
import frMap from "./locales/fr/map.json";
import frErrors from "./locales/fr/errors.json";
import frValidation from "./locales/fr/validation.json";

// ─── English translations (fallback) ──────────────────────────────────────
import enCommon from "./locales/en/common.json";
import enAuth from "./locales/en/auth.json";
import enNavigation from "./locales/en/navigation.json";
import enDashboard from "./locales/en/dashboard.json";
import enTurret from "./locales/en/turret.json";
import enDevice from "./locales/en/device.json";
import enUser from "./locales/en/user.json";
import enRole from "./locales/en/role.json";
import enPermission from "./locales/en/permission.json";
import enHostConfig from "./locales/en/hostConfig.json";
import enReports from "./locales/en/reports.json";
import enMap from "./locales/en/map.json";
import enErrors from "./locales/en/errors.json";
import enValidation from "./locales/en/validation.json";

import { LANGUAGE_STORAGE_KEY } from "./config";
import { FEATURE_FLAGS } from "@/config/featureFlags";

const FF_I18N = FEATURE_FLAGS.i18n;

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init({
    // ── Resources (bundled — offline-first) ──────────────────────────────
    resources: {
      ...(FF_I18N.french && {
        fr: {
          common: frCommon,
          auth: frAuth,
          navigation: frNavigation,
          dashboard: frDashboard,
          turret: frTurret,
          device: frDevice,
          user: frUser,
          role: frRole,
          permission: frPermission,
          hostConfig: frHostConfig,
          reports: frReports,
          map: frMap,
          errors: frErrors,
          validation: frValidation,
        },
      }),
      en: {
        common: enCommon,
        auth: enAuth,
        navigation: enNavigation,
        dashboard: enDashboard,
        turret: enTurret,
        device: enDevice,
        user: enUser,
        role: enRole,
        permission: enPermission,
        hostConfig: enHostConfig,
        reports: enReports,
        map: enMap,
        errors: enErrors,
        validation: enValidation,
      },
    },

    // ── Language settings ─────────────────────────────────────────────────
    defaultNS: "common",
    fallbackLng: "en",
    // Force English when French is disabled
    lng: FF_I18N.french ? undefined : "en",
    supportedLngs: FF_I18N.french ? ["fr", "en"] : ["en"],

    // ── Detection order: localStorage → browser navigator ─────────────────
    detection: {
      order: ["localStorage", "navigator"],
      caches: ["localStorage"],
      lookupLocalStorage: LANGUAGE_STORAGE_KEY,
    },

    // ── Interpolation ─────────────────────────────────────────────────────
    interpolation: {
      escapeValue: false, // React handles XSS escaping
    },

    // ── Pluralization ─────────────────────────────────────────────────────
    // Uses i18next built-in plural rules (supports _plural suffix)
    // e.g. "key": "{{count}} item" + "key_plural": "{{count}} items"

    // ── Dev tooling ───────────────────────────────────────────────────────
    debug: import.meta.env.DEV,
    saveMissing: import.meta.env.DEV, // Logs missing keys in development
  });

export default i18n;
