/**
 * TypeScript Declaration for i18next Type Safety
 *
 * Extends i18next's module to provide:
 *  - Full autocompletion for all translation keys in t()
 *  - Compile-time errors for invalid/missing keys
 *  - Type-safe interpolation parameters
 *
 * Usage:
 *   const { t } = useTranslation('turret');
 *   t('fields.name')        // ✅ Valid
 *   t('fields.nonExistent') // ❌ TypeScript error
 */

import "i18next";

// Import French locale as the authoritative source of truth for types
import type frCommon from "./locales/fr/common.json";
import type frAuth from "./locales/fr/auth.json";
import type frNavigation from "./locales/fr/navigation.json";
import type frDashboard from "./locales/fr/dashboard.json";
import type frTurret from "./locales/fr/turret.json";
import type frDevice from "./locales/fr/device.json";
import type frUser from "./locales/fr/user.json";
import type frRole from "./locales/fr/role.json";
import type frPermission from "./locales/fr/permission.json";
import type frHostConfig from "./locales/fr/hostConfig.json";
import type frReports from "./locales/fr/reports.json";
import type frMap from "./locales/fr/map.json";
import type frErrors from "./locales/fr/errors.json";
import type frValidation from "./locales/fr/validation.json";

declare module "i18next" {
  interface CustomTypeOptions {
    defaultNS: "common";
    resources: {
      common: typeof frCommon;
      auth: typeof frAuth;
      navigation: typeof frNavigation;
      dashboard: typeof frDashboard;
      turret: typeof frTurret;
      device: typeof frDevice;
      user: typeof frUser;
      role: typeof frRole;
      permission: typeof frPermission;
      hostConfig: typeof frHostConfig;
      reports: typeof frReports;
      map: typeof frMap;
      errors: typeof frErrors;
      validation: typeof frValidation;
    };
  }
}
