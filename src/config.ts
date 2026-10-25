/** Parsed, typed environment variables — the only place `import.meta.env` should be read directly. */
export const env = {
  // Trailing slash stripped so raw `fetch()` calls that manually join this with a leading-slash
  // path (the SSE streaming request in use-chat-streaming.ts) never produce a `//` in the URL —
  // axios-based calls are already safe since axios's own baseURL joining handles this, but a
  // misconfigured deploy env var (a trailing slash on VITE_API_URL) broke the raw-fetch path.
  apiUrl: import.meta.env.VITE_API_URL.replace(/\/+$/, ''),
  appName: import.meta.env.VITE_APP_NAME,
  appEnv: import.meta.env.VITE_APP_ENV,
  isDev: import.meta.env.DEV,
  isProd: import.meta.env.PROD,
  analyticsYearFilterCount: Number(import.meta.env.VITE_ANALYTICS_YEAR_FILTER_COUNT) || 6,
  analyticsYearFilterMinYear: Number(import.meta.env.VITE_ANALYTICS_YEAR_FILTER_MIN_YEAR) || 2020,
  analyticsTrendYearlyCount: Number(import.meta.env.VITE_ANALYTICS_TREND_YEARLY_COUNT) || 6,
} as const

/**
 * Every backend route path, in one place, grouped by module.
 *
 * The `auth`/`user` groups are unversioned (`/api/users`) while every other
 * module — including `admin` — is versioned (`/api/v1/...`). `admin.users`
 * used to be unversioned too; the backend moved it to `/api/v1/admin/users`
 * for consistency with the categories/notifications/email/stats admin
 * routers, all of which were versioned from the start.
 *
 * `importExport` route contracts were confirmed against the running backend's
 * OpenAPI schema (GET /openapi.json) before being added here.
 */
export const API_ENDPOINTS = {
  auth: {
    signup: '/api/users/signup',
    verifySignupOtp: '/api/users/verify-signup-otp',
    /** Schema exists on the backend but no route is wired up yet — see auth.api.ts. */
    resendSignupOtp: '/api/users/resend-otp',
    login: '/api/users/login',
    loginJson: '/api/users/login-json',
    refreshToken: '/api/users/refresh-token',
    logout: '/api/users/logout',
    logoutAllDevices: '/api/users/logout-all-devices',
    me: '/api/users/me',
    forgotPassword: '/api/users/forgot-password',
    verifyResetOtp: '/api/users/verify-reset-otp',
    resetPassword: '/api/users/reset-password',
    changePassword: '/api/users/change-password',
  },
  user: {
    updateUsername: '/api/users/update-username',
    updateProfile: '/api/users/update-profile',
    profile: '/api/users/profile',
    deleteUser: '/api/users/delete-user',
  },
  admin: {
    users: '/api/v1/admin/users',
    user: (userId: string) => `/api/v1/admin/users/${userId}`,
    setUserActive: (userId: string) => `/api/v1/admin/users/${userId}/active`,
    unlockUser: (userId: string) => `/api/v1/admin/users/${userId}/unlock`,
    updateUserRole: (userId: string) => `/api/v1/admin/users/${userId}/role`,
    userSessions: (userId: string) => `/api/v1/admin/users/${userId}/sessions`,
    userAiAssistant: (userId: string) => `/api/v1/admin/users/${userId}/ai-assistant`,
    aiAssistantOverview: '/api/v1/admin/ai-assistant/overview',
    aiAssistantProviders: '/api/v1/admin/ai-assistant/providers',
    aiAssistantUsageTimeseries: '/api/v1/admin/ai-assistant/usage/timeseries',
    aiAssistantUsers: '/api/v1/admin/ai-assistant/users',
    aiAssistantLogs: '/api/v1/admin/ai-assistant/logs',
    categories: '/api/v1/admin/categories',
    category: (categoryId: string) => `/api/v1/admin/categories/${categoryId}`,
    notificationsBroadcast: '/api/v1/admin/notifications/broadcast',
    notificationDeliveryLogs: '/api/v1/admin/notifications/delivery-logs',
    emailConfig: '/api/v1/admin/email/config',
    emailSend: '/api/v1/admin/email/send',
    statsOverview: '/api/v1/admin/stats/overview',
  },
  categories: {
    list: '/api/v1/categories',
    detail: (categoryId: string) => `/api/v1/categories/${categoryId}`,
    restore: (categoryId: string) => `/api/v1/categories/${categoryId}/restore`,
  },
  expenses: {
    list: '/api/v1/expenses',
    detail: (expenseId: string) => `/api/v1/expenses/${expenseId}`,
  },
  dashboard: {
    summary: '/api/v1/dashboard/summary',
  },
  analytics: {
    trends: '/api/v1/analytics/trends',
    categories: '/api/v1/analytics/categories',
    calendarHeatmap: '/api/v1/analytics/calendar-heatmap',
  },
  importExport: {
    importPreview: '/api/v1/import/expenses/preview',
    importConfirm: '/api/v1/import/expenses/confirm',
    export: '/api/v1/export/expenses',
  },
  /** Confirmed against the running backend's OpenAPI schema and `src/modules/reports/router.py`. */
  reports: {
    generate: '/api/v1/reports/generate',
    sendNow: '/api/v1/reports/send-now',
  },
  /** Confirmed against `src/modules/recurring_expenses/router.py` on the backend. */
  recurringExpenses: {
    list: '/api/v1/recurring-expenses',
    detail: (recurringExpenseId: string) => `/api/v1/recurring-expenses/${recurringExpenseId}`,
    pause: (recurringExpenseId: string) => `/api/v1/recurring-expenses/${recurringExpenseId}/pause`,
    resume: (recurringExpenseId: string) => `/api/v1/recurring-expenses/${recurringExpenseId}/resume`,
    run: (recurringExpenseId: string) => `/api/v1/recurring-expenses/${recurringExpenseId}/run`,
  },
  /** Confirmed against `src/modules/notifications/router.py` on the backend. */
  notifications: {
    list: '/api/v1/notifications',
    unreadCount: '/api/v1/notifications/unread-count',
    readAll: '/api/v1/notifications/read-all',
    markRead: (notificationId: string) => `/api/v1/notifications/${notificationId}/read`,
    detail: (notificationId: string) => `/api/v1/notifications/${notificationId}`,
  },
  notificationPreferences: {
    list: '/api/v1/notification-preferences',
    update: (notificationType: string) => `/api/v1/notification-preferences/${notificationType}`,
  },
  /** Confirmed against the running backend's OpenAPI schema and `src/modules/ai_assistant/router.py`. */
  chats: {
    list: '/api/v1/chats',
    detail: (chatId: string) => `/api/v1/chats/${chatId}`,
    messages: (chatId: string) => `/api/v1/chats/${chatId}/messages`,
    cancelMessage: (chatId: string, messageId: string) => `/api/v1/chats/${chatId}/messages/${messageId}/cancel`,
  },
  /** Expense add/edit proposals made by the assistant — nothing is written until the user confirms. */
  assistantActions: {
    detail: (actionId: string) => `/api/v1/ai-assistant/actions/${actionId}`,
    confirm: (actionId: string) => `/api/v1/ai-assistant/actions/${actionId}/confirm`,
    cancel: (actionId: string) => `/api/v1/ai-assistant/actions/${actionId}/cancel`,
  },
} as const

/** External links and contact addresses used across the site (footer, legal pages, etc). */
export const SITE_LINKS = {
  github: 'https://github.com/akgaur12',
  medium: 'https://medium.com/@ak_gaur',
  linkedin: 'https://www.linkedin.com/in/akgaur12/',
  privacyEmail: 'support.spenza@gmail.com',
  legalEmail: 'support.spenza@gmail.com',
} as const
