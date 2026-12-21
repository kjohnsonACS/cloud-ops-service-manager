import { InjectionToken } from '@angular/core';
import { environment } from '../../environments/environment';

export interface PortalAuthConfig {
  readonly production: boolean;
  readonly allowLocalDemoAuth: boolean;
  readonly authBasePath: string;
  readonly apiBasePath: string;
}

export const PORTAL_AUTH_CONFIG = new InjectionToken<PortalAuthConfig>('PORTAL_AUTH_CONFIG', {
  providedIn: 'root',
  factory: () => environment,
});

export type PortalAuthMode = 'demo' | 'live';

/** Never enable the local demo login for a remote hostname or production bundle. */
export function resolveAuthMode(
  config: Pick<PortalAuthConfig, 'production' | 'allowLocalDemoAuth'>,
  hostname: string,
): PortalAuthMode {
  const host = hostname.toLowerCase();
  const isLoopback =
    host === 'localhost' || host === '127.0.0.1' || host === '[::1]' || host === '::1';
  return !config.production && config.allowLocalDemoAuth && isLoopback ? 'demo' : 'live';
}
