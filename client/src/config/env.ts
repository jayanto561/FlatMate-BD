export const env = {
  appName: import.meta.env.VITE_APP_NAME || 'FlatMate BD',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL?.trim() || null,
} as const
