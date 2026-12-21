import { inject, Injectable } from '@angular/core';
import { DashboardData, InstanceAction } from '../models/instance.model';
import { InstanceRepository } from '../services/instance.repository';
import { AuthService } from '../auth/auth.service';
import { PORTAL_AUTH_CONFIG } from '../auth/auth.config';

/**
 * LIVE API CONTRACT (implement these endpoints behind the authenticated BFF):
 * GET  /api/dashboard -> { instances: Ec2Instance[], activity: ActivityEvent[] }
 * POST /api/actions   -> accepts { instanceKey, action } and X-CSRF-Token
 * Server must validate cookie, CSRF, user permissions, AWS account, region, and action.
 */
@Injectable()
export class LiveInstanceRepository extends InstanceRepository {
  private readonly auth = inject(AuthService);
  private readonly config = inject(PORTAL_AUTH_CONFIG);

  private async readResponse(response: Response): Promise<Response> {
    if (response.status === 401) {
      this.auth.invalidate();
      throw new Error('Your session has expired. Please sign in again.');
    }
    if (!response.ok) {
      throw new Error(`Resource service request failed (${response.status}).`);
    }
    return response;
  }

  override async getDashboardData(): Promise<DashboardData> {
    const response = await this.readResponse(
      await fetch(`${this.config.apiBasePath}/dashboard`, {
        method: 'GET',
        credentials: 'include',
        cache: 'no-store',
        headers: { Accept: 'application/json' },
      }),
    );
    const data = (await response.json()) as DashboardData;
    if (!Array.isArray(data?.instances) || !Array.isArray(data?.activityEvents)) {
      throw new Error('Invalid dashboard response from the resource service.');
    }
    return data;
  }

  override async performAction(instanceKey: string, action: InstanceAction): Promise<void> {
    const csrf = this.auth.csrfToken;
    if (!csrf) throw new Error('The authentication service did not provide a CSRF token.');
    await this.readResponse(
      await fetch(`${this.config.apiBasePath}/actions`, {
        method: 'POST',
        credentials: 'include',
        cache: 'no-store',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrf,
        },
        body: JSON.stringify({ instanceKey, action }),
      }),
    );
  }
}
