import { DOCUMENT } from '@angular/common';
import { Injectable, inject, signal, computed } from '@angular/core';
import { PORTAL_AUTH_CONFIG, PortalAuthMode, resolveAuthMode } from './auth.config';

export interface PortalIdentity {
  readonly name: string;
  readonly initials: string;
  readonly email?: string;
  readonly accessLabel: string;
}

interface SessionResponse {
  readonly authenticated: boolean;
  readonly user?: { readonly name?: string; readonly email?: string; readonly initials?: string };
  readonly csrfToken?: string;
}

export type AuthStatus =
  'checking' | 'unauthenticated' | 'authenticating' | 'authenticated' | 'error';

function safeName(value: unknown): string | null {
  return typeof value === 'string' && value.trim().length > 0 ? value.trim().slice(0, 120) : null;
}

function initialsFromName(name: string): string {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part.slice(0, 1))
    .join('')
    .toUpperCase();
}

/**
 * Local: memory-only demo identity, no credentials and no network requests.
 * Remote: authenticated session must be verified by a trusted same-origin BFF.
 * Never save credentials, access tokens or session material in localStorage.
 */
@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly document = inject(DOCUMENT);
  private readonly config = inject(PORTAL_AUTH_CONFIG);

  readonly mode: PortalAuthMode = resolveAuthMode(this.config, this.document.location.hostname);
  readonly status = signal<AuthStatus>('checking');
  readonly user = signal<PortalIdentity | null>(null);
  readonly error = signal<string | null>(null);
  readonly isAuthenticated = computed(
    () => this.status() === 'authenticated' && this.user() !== null,
  );

  /** Private CSRF token is returned by the BFF for same-origin mutation requests. */
  private csrf: string | null = null;
  get csrfToken(): string | null {
    return this.csrf;
  }

  async initialize(): Promise<void> {
    this.status.set('checking');
    this.error.set(null);
    this.user.set(null);
    this.csrf = null;

    if (this.mode === 'demo') {
      this.status.set('unauthenticated');
      return;
    }

    try {
      const response = await fetch(`${this.config.authBasePath}/session`, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      });
      if (response.status === 401) {
        this.status.set('unauthenticated');
        return;
      }
      if (!response.ok) throw new Error('Session endpoint returned an error.');
      const session = (await response.json()) as SessionResponse;
      if (session.authenticated === false) {
        this.status.set('unauthenticated');
        return;
      }
      const name = safeName(session.user?.name);
      if (session.authenticated !== true || !name) {
        throw new Error('Session response was missing a verified user.');
      }
      this.csrf = typeof session.csrfToken === 'string' ? session.csrfToken : null;
      this.user.set({
        name,
        initials:
          safeName(session.user?.initials)?.slice(0, 3).toUpperCase() ?? initialsFromName(name),
        ...(safeName(session.user?.email) ? { email: safeName(session.user?.email)! } : {}),
        accessLabel: 'Authorized access',
      });
      this.status.set('authenticated');
    } catch {
      this.error.set(
        'Unable to verify your organization session. Check the authentication service and try again.',
      );
      this.status.set('error');
    }
  }

  async signIn(): Promise<void> {
    if (this.status() === 'authenticating' || this.isAuthenticated()) return;
    this.error.set(null);

    if (this.mode === 'demo') {
      this.user.set({ name: 'Demo user', initials: 'DU', accessLabel: 'Illustrative access' });
      this.status.set('authenticated');
      return;
    }

    this.status.set('authenticating');
    const returnTo = this.document.location.origin + this.document.location.pathname;
    // The same-origin backend redirects to the organization's IdP.
    this.document.location.assign(
      `${this.config.authBasePath}/login?returnTo=${encodeURIComponent(returnTo)}`,
    );
  }

  /** CSRF-protected live sign-out; never clear a live session before server confirmation. */
  async signOut(): Promise<boolean> {
    if (this.mode === 'demo') {
      this.invalidate();
      return true;
    }
    if (!this.csrf) {
      this.error.set(
        'Unable to sign out: no CSRF token was provided by the authentication service.',
      );
      return false;
    }
    try {
      const response = await fetch(`${this.config.authBasePath}/logout`, {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: { 'X-CSRF-Token': this.csrf, Accept: 'application/json' },
      });
      if (!response.ok && response.status !== 401) throw new Error('Sign-out request rejected.');
      this.invalidate();
      return true;
    } catch {
      this.error.set('Unable to sign out. Please retry or contact your administrator.');
      return false;
    }
  }

  /** Used on 401s from the live resource API. This only changes UI state. */
  invalidate(): void {
    this.user.set(null);
    this.csrf = null;
    this.error.set(null);
    this.status.set('unauthenticated');
  }
}
