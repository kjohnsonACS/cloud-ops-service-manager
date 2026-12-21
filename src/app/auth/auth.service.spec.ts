import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PORTAL_AUTH_CONFIG, PortalAuthConfig } from './auth.config';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const redirects = vi.fn();
  const devConfig: PortalAuthConfig = {
    production: false,
    allowLocalDemoAuth: true,
    authBasePath: '/auth',
    apiBasePath: '/api',
  };
  const prodConfig: PortalAuthConfig = {
    ...devConfig,
    production: true,
    allowLocalDemoAuth: false,
  };

  function create(config = devConfig, hostname = 'localhost') {
    const fakeDocument = {
      location: {
        hostname,
        origin: `https://${hostname}`,
        pathname: '/portal',
        assign: redirects,
      },
    } as unknown as Document;
    TestBed.configureTestingModule({
      providers: [
        { provide: DOCUMENT, useValue: fakeDocument },
        { provide: PORTAL_AUTH_CONFIG, useValue: config },
      ],
    });
    return TestBed.inject(AuthService);
  }

  afterEach(() => {
    vi.unstubAllGlobals();
    redirects.mockReset();
    TestBed.resetTestingModule();
  });

  it('requires a Login click before entering local demo mode', async () => {
    const service = create();
    await service.initialize();
    expect(service.status()).toBe('unauthenticated');
    expect(service.isAuthenticated()).toBe(false);
    await service.signIn();
    expect(service.status()).toBe('authenticated');
    expect(service.user()?.name).toBe('Demo user');
    expect(redirects).not.toHaveBeenCalled();
    service.signOut();
    expect(service.isAuthenticated()).toBe(false);
    expect(service.user()).toBeNull();
  });

  it('verifies the server session instead of enabling demo auth on a remote hostname', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ status: 401, ok: false });
    vi.stubGlobal('fetch', fetchMock);
    const service = create(devConfig, 'portal.example.org');
    await service.initialize();
    expect(service.mode).toBe('live');
    expect(service.isAuthenticated()).toBe(false);
    expect(fetchMock).toHaveBeenCalledWith(
      '/auth/session',
      expect.objectContaining({ credentials: 'include' }),
    );
    await service.signIn();
    expect(redirects).toHaveBeenCalledWith(
      '/auth/login?returnTo=https%3A%2F%2Fportal.example.org%2Fportal',
    );
  });

  it('accepts only a verified server identity in the live session response', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue({
        status: 200,
        ok: true,
        json: async () => ({
          authenticated: true,
          user: { name: 'Jamie Admin', email: 'jamie@example.org' },
          csrfToken: 'opaque',
        }),
      }),
    );
    const service = create(prodConfig);
    await service.initialize();
    expect(service.status()).toBe('authenticated');
    expect(service.user()).toEqual({
      name: 'Jamie Admin',
      email: 'jamie@example.org',
      initials: 'JA',
      accessLabel: 'Authorized access',
    });
    expect(service.csrfToken).toBe('opaque');
    service.invalidate();
    expect(service.csrfToken).toBeNull();
    expect(service.isAuthenticated()).toBe(false);
  });

  it('fails closed on missing/invalid live session service', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('network')));
    const service = create(prodConfig);
    await service.initialize();
    expect(service.status()).toBe('error');
    expect(service.isAuthenticated()).toBe(false);
    expect(service.error()).toContain('Unable to verify');
  });
  it('logs out live sessions with CSRF-protected POST and clears identity only after success', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({
          authenticated: true,
          user: { name: 'Jamie Admin' },
          csrfToken: 'csrf123',
        }),
      })
      .mockResolvedValueOnce({ status: 204, ok: true });
    vi.stubGlobal('fetch', fetchMock);
    const service = create(prodConfig);
    await service.initialize();
    expect(service.isAuthenticated()).toBe(true);
    expect(await service.signOut()).toBe(true);
    expect(service.isAuthenticated()).toBe(false);
    expect(fetchMock).toHaveBeenLastCalledWith(
      '/auth/logout',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: expect.objectContaining({ 'X-CSRF-Token': 'csrf123' }),
      }),
    );
  });

  it('retains live identity when remote sign-out fails', async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce({
        status: 200,
        ok: true,
        json: async () => ({
          authenticated: true,
          user: { name: 'Jamie Admin' },
          csrfToken: 'csrf123',
        }),
      })
      .mockRejectedValueOnce(new Error('service unavailable'));
    vi.stubGlobal('fetch', fetchMock);
    const service = create(prodConfig);
    await service.initialize();
    expect(await service.signOut()).toBe(false);
    expect(service.isAuthenticated()).toBe(true);
    expect(service.error()).toContain('Unable to sign out');
  });
});
