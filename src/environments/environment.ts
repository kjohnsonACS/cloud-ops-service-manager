/** Safe default for any non-development build. */
export const environment = {
  production: true,
  allowLocalDemoAuth: false,
  authBasePath: '/auth',
  apiBasePath: '/api',
} as const;
