/** Demo sign-in works only in development builds served at a loopback hostname. */
export const environment = {
  production: false,
  allowLocalDemoAuth: true,
  authBasePath: '/auth',
  apiBasePath: '/api',
} as const;
