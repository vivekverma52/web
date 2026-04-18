/**
 * i18n Test Utilities
 *
 * Provides a lightweight i18next instance for Vitest / React Testing Library.
 * - Returns translation keys as-is (avoids need for real locale files in tests)
 * - Wraps components with I18nextProvider automatically
 * - Exports renderWithI18n as a drop-in replacement for @testing-library/react's render
 *
 * Usage:
 *   import { renderWithI18n, changeTestLanguage } from '@/test/i18n-test-utils';
 *
 *   it('renders login form', () => {
 *     renderWithI18n(<Login />);
 *     expect(screen.getByRole('button')).toBeInTheDocument();
 *   });
 *
 *   it('renders in French', () => {
 *     changeTestLanguage('fr');
 *     renderWithI18n(<Login />);
 *   });
 */

import React from "react";
import i18n from "i18next";
import { initReactI18next } from "react-i18next";
import { I18nextProvider } from "react-i18next";
import { render, type RenderOptions } from "@testing-library/react";
import { type ReactElement } from "react";

// ── Test i18n instance ────────────────────────────────────────────────────
// Uses the actual French translations so assertions match real rendered text.
// Import all French locales for realistic test output:
import frCommon from "../i18n/locales/fr/common.json";
import frAuth from "../i18n/locales/fr/auth.json";
import frNavigation from "../i18n/locales/fr/navigation.json";
import frDashboard from "../i18n/locales/fr/dashboard.json";
import frTurret from "../i18n/locales/fr/turret.json";
import frDevice from "../i18n/locales/fr/device.json";
import frUser from "../i18n/locales/fr/user.json";
import frRole from "../i18n/locales/fr/role.json";
import frPermission from "../i18n/locales/fr/permission.json";
import frHostConfig from "../i18n/locales/fr/hostConfig.json";
import frReports from "../i18n/locales/fr/reports.json";
import frMap from "../i18n/locales/fr/map.json";
import frErrors from "../i18n/locales/fr/errors.json";
import frValidation from "../i18n/locales/fr/validation.json";
import enCommon from "../i18n/locales/en/common.json";
import enAuth from "../i18n/locales/en/auth.json";

export const testI18n = i18n.createInstance();

testI18n.use(initReactI18next).init({
  lng: "fr",
  fallbackLng: "en",
  defaultNS: "common",
  resources: {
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
    en: {
      common: enCommon,
      auth: enAuth,
    },
  },
  interpolation: { escapeValue: false },
  // Synchronous in tests — no async needed
  initImmediate: false,
});

// ── Wrapper ───────────────────────────────────────────────────────────────
const I18nWrapper = ({ children }: { children: React.ReactNode }) => (
  <I18nextProvider i18n={testI18n}>{children}</I18nextProvider>
);

// ── renderWithI18n ────────────────────────────────────────────────────────
export function renderWithI18n(
  ui: ReactElement,
  options?: Omit<RenderOptions, "wrapper">
) {
  return render(ui, { wrapper: I18nWrapper, ...options });
}

// ── Utility: switch language during a test ───────────────────────────────
export function changeTestLanguage(lng: "fr" | "en") {
  testI18n.changeLanguage(lng);
}

// ── Re-export testing-library for convenience ────────────────────────────
export * from "@testing-library/react";
