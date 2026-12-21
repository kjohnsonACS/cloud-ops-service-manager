import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';

import { Ec2Instance } from '../../models/instance.model';
import { InstanceMobileCardComponent } from './instance-mobile-card.component';

// Test fixtures only — independent of the demo repository.
/** Flush signal-input updates through the component and its OnPush children. */
async function render(fixture: ComponentFixture<InstanceMobileCardComponent>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

const RUNNING: Ec2Instance = {
  key: '111111111111:us-east-1:i-alpha',
  instanceId: 'i-alpha',
  name: 'Alpha API',
  accountName: 'Research Dev',
  accountId: '111111111111',
  region: 'us-east-1',
  environment: 'Development',
  owner: 'Research',
  state: 'running',
  health: 'healthy',
  schedule: {
    description: 'Weekdays 8 AM–6 PM',
    timezone: 'America/New_York',
    nextAction: 'Stop at 6 PM',
  },
  permittedActions: ['stop', 'reboot'],
  protectedReason: null,
  lastChanged: '2026-12-01T10:00:00Z',
};

const STOPPED: Ec2Instance = {
  ...RUNNING,
  key: '222222222222:us-west-2:i-beta',
  instanceId: 'i-beta',
  name: 'Beta Worker',
  accountName: 'Analytics Dev',
  accountId: '222222222222',
  region: 'us-west-2',
  state: 'stopped',
  schedule: null,
  permittedActions: ['start'],
};

const VIEW_ONLY: Ec2Instance = {
  ...RUNNING,
  name: 'Production API',
  permittedActions: [],
  protectedReason: 'Protected production instance',
};

const TRANSITIONING: Ec2Instance = {
  ...RUNNING,
  name: 'Starting Worker',
  state: 'pending',
  permittedActions: ['stop'],
};

describe('InstanceMobileCardComponent', () => {
  async function create(instance: Ec2Instance = RUNNING) {
    await TestBed.configureTestingModule({
      imports: [InstanceMobileCardComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(InstanceMobileCardComponent);
    fixture.componentRef.setInput('instance', instance);
    await render(fixture);
    return fixture;
  }

  it('renders the instance identity, status, account, Region, and schedule', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('article')?.getAttribute('aria-label')).toBe('Alpha API');
    expect(root.querySelector('.instance-name')?.textContent?.trim()).toBe('Alpha API');
    expect(root.querySelector('.mono-sub')?.textContent?.trim()).toBe('i-alpha');
    expect(root.querySelector('.state-pill')?.textContent).toContain('Running');
    expect(root.querySelectorAll('app-instance-action-button')).toHaveLength(1);
    expect(root.querySelector('.state-pill')?.classList.contains('is-running')).toBe(true);
    expect(root.querySelector('.mobile-meta')?.textContent).toContain('Research Dev');
    expect(root.querySelector('.mobile-meta')?.textContent).toContain('us-east-1');
    expect(root.querySelector('.mobile-meta')?.textContent).toContain('Weekdays 8 AM–6 PM');
    expect(root.querySelector('.mobile-meta')?.textContent).toContain('Stop at 6 PM');
  });

  it('shows unscheduled values and a Start control for stopped instances', async () => {
    const fixture = await create(STOPPED);
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.state-pill')?.textContent).toContain('Stopped');
    expect(root.querySelector('.state-pill')?.classList.contains('is-stopped')).toBe(true);
    expect(root.querySelector('.mobile-meta')?.textContent).toContain('Not scheduled');
    expect(root.querySelector('.mobile-meta')?.textContent).toContain('—');
    expect(
      root.querySelector<HTMLButtonElement>(
        'app-instance-action-button [aria-label="Start Beta Worker"]',
      ),
    ).not.toBeNull();
  });

  it('emits details for both the instance name and View details button', async () => {
    const fixture = await create();
    const onDetails = vi.fn();
    fixture.componentInstance.detailsRequested.subscribe(onDetails);
    const root = fixture.nativeElement as HTMLElement;

    root.querySelector<HTMLButtonElement>('.instance-name')!.click();
    root.querySelector<HTMLButtonElement>('.mobile-actions .button-quiet')!.click();

    expect(onDetails).toHaveBeenCalledTimes(2);
    expect(onDetails).toHaveBeenNthCalledWith(1, RUNNING);
    expect(onDetails).toHaveBeenNthCalledWith(2, RUNNING);
  });

  it('emits permitted Stop and Start actions', async () => {
    const fixture = await create();
    const onAction = vi.fn();
    fixture.componentInstance.actionRequested.subscribe(onAction);
    let root = fixture.nativeElement as HTMLElement;

    root
      .querySelector<HTMLButtonElement>('app-instance-action-button [aria-label="Stop Alpha API"]')!
      .click();
    expect(onAction).toHaveBeenLastCalledWith({ instance: RUNNING, action: 'stop' });

    fixture.componentRef.setInput('instance', STOPPED);
    await render(fixture);
    root = fixture.nativeElement as HTMLElement;
    root
      .querySelector<HTMLButtonElement>(
        'app-instance-action-button [aria-label="Start Beta Worker"]',
      )!
      .click();

    expect(onAction).toHaveBeenLastCalledWith({ instance: STOPPED, action: 'start' });
    expect(onAction).toHaveBeenCalledTimes(2);
  });

  it('shows View only instead of an action when there are no permissions', async () => {
    const fixture = await create(VIEW_ONLY);
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.read-only-label')?.textContent?.trim()).toBe('View only');
    expect(root.querySelector('.mobile-actions .button-primary')).toBeNull();
  });

  it('shows Action unavailable while transitioning', async () => {
    const fixture = await create(TRANSITIONING);
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.state-pill')?.textContent).toContain('Starting');
    expect(root.querySelector('.state-pill')?.classList.contains('is-transition')).toBe(true);
    expect(root.querySelector('.read-only-label')?.textContent?.trim()).toBe('Action unavailable');
  });

  it('disables actions while any instance is busy, including programmatic requests', async () => {
    const fixture = await create();
    const onAction = vi.fn();
    fixture.componentInstance.actionRequested.subscribe(onAction);
    fixture.componentRef.setInput('busyKey', STOPPED.key);
    await render(fixture);

    const root = fixture.nativeElement as HTMLElement;
    const stop = root.querySelector<HTMLButtonElement>(
      'app-instance-action-button [aria-label="Stop Alpha API"]',
    );
    expect(stop?.disabled).toBe(true);
    stop?.click();
    expect(onAction).not.toHaveBeenCalled();
  });

  it('prevents operations for protected instances even if an action is listed', async () => {
    const fixture = await create({
      ...RUNNING,
      protectedReason: 'Protected by policy',
    });
    const onAction = vi.fn();
    fixture.componentInstance.actionRequested.subscribe(onAction);
    const root = fixture.nativeElement as HTMLElement;

    expect(
      root.querySelector<HTMLButtonElement>(
        'app-instance-action-button [aria-label="Stop Alpha API"]',
      )?.disabled,
    ).toBe(true);
    root
      .querySelector<HTMLButtonElement>('app-instance-action-button [aria-label="Stop Alpha API"]')
      ?.click();
    expect(onAction).not.toHaveBeenCalled();
  });

  it('updates when its parent supplies a different instance', async () => {
    const fixture = await create();
    fixture.componentRef.setInput('instance', STOPPED);
    await render(fixture);
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.instance-name')?.textContent).toContain('Beta Worker');
    expect(root.querySelector('article')?.getAttribute('aria-label')).toBe('Beta Worker');
    expect(root.querySelector('.state-pill')?.textContent).toContain('Stopped');
  });
});
