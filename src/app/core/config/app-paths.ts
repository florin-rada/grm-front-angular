export type SettingsTab = 'cost-models' | 'alert-rules' | 'gitlab' | 'ownership';

export const APP_PATHS = {
  dashboard: '/dashboard',
  runners: '/runners',
  runner: (id: number) => `/runners/${id}`,
  costs: '/costs',
  insights: '/insights',
  reports: '/reports',
  settings: '/settings',
  settingsTab: (tab: SettingsTab) => `/settings?tab=${tab}`,
  teams: '/teams',
  team: (id: number) => `/teams/${id}`,
  login: '/auth/login',
  register: '/auth/register',
  callback: '/auth/callback',
} as const;
