import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi, afterEach } from 'vitest';
import { AuthService } from '../auth/auth.service';
import { PORTAL_AUTH_CONFIG } from '../auth/auth.config';
import { LiveInstanceRepository } from './live-instance.repository';

describe('LiveInstanceRepository', () => {
  const auth = { csrfToken: 'csrf-value', invalidate: vi.fn() };
  function create() {
    TestBed.configureTestingModule({
      providers: [
        LiveInstanceRepository,
        { provide: AuthService, useValue: auth },
        { provide: PORTAL_AUTH_CONFIG, useValue: { apiBasePath: '/api' } },
      ],
    });
    return TestBed.inject(LiveInstanceRepository);
  }
  afterEach(() => {
    vi.unstubAllGlobals();
    auth.invalidate.mockReset();
    TestBed.resetTestingModule();
  });
  it('requests authenticated dashboard data with credentials', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      status: 200,
      ok: true,
      json: async () => ({ instances: [], activityEvents: [] }),
    });
    vi.stubGlobal('fetch', fetchMock);
    expect(await create().getDashboardData()).toEqual({ instances: [], activityEvents: [] });
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/dashboard',
      expect.objectContaining({ credentials: 'include' }),
    );
  });
  it('uses a CSRF token for mutation and invalidates on expired session', async () => {
    const fetchMock = vi.fn().mockResolvedValue({ status: 401, ok: false });
    vi.stubGlobal('fetch', fetchMock);
    await expect(create().performAction('1/us-east-1/i-test', 'stop')).rejects.toThrow(
      'session has expired',
    );
    expect(fetchMock).toHaveBeenCalledWith(
      '/api/actions',
      expect.objectContaining({
        method: 'POST',
        credentials: 'include',
        headers: expect.objectContaining({ 'X-CSRF-Token': 'csrf-value' }),
      }),
    );
    expect(auth.invalidate).toHaveBeenCalledOnce();
  });
});
