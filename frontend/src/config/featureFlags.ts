/**
 * Feature Flags
 * Set a flag to `false` to hide that section from the UI.
 * Set it to `true` to show it.
 */
export const FEATURE_FLAGS = {
  userManagement: {
    users: true,
    roles: true,
    permissions: false,
    locations: true,
  },

  pages: {
    /** Show the Turret Location map page in the sidebar. */
    turretLocation: false,
    /** Show the Deals/Alerts dashboard page in the sidebar. */
    deals: false,
  },

  i18n: {
    /** Enable French language support. Set to false to use English only. */
    french: false,
    /** Show the language switcher in the header. */
    languageSwitcher: false,
  },
} as const;
