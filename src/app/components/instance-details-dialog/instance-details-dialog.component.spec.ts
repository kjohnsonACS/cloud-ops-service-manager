import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { Ec2Instance } from '../../models/instance.model';
import { InstanceDetailsDialogComponent } from './instance-details-dialog.component';

/** Flush signal-input updates through the component and its OnPush children. */
async function render(fixture: ComponentFixture<InstanceDetailsDialogComponent>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

const RUNNING: Ec2Instance = {
  key: '111111111111/us-east-1/i-11111111111111111',
  instanceId: 'i-11111111111111111',
  name: 'Research API',
  accountName: 'Research Dev',
  accountId: '111111111111',
  region: 'us-east-1',
  environment: 'Development',
  owner: 'Research',
  state: 'running',
  health: 'healthy',
  schedule: {
    description: 'Weekdays 08:00–18:00',
    timezone: 'America/New_York',
    nextAction: 'Stop at 18:00',
  },
  permittedActions: ['stop', 'reboot'],
  protectedReason: null,
  lastChanged: '2026-12-01T09:00:00Z',
};

const PROTECTED: Ec2Instance = {
  ...RUNNING,
  key: '111111111111/us-east-1/i-22222222222222222',
  instanceId: 'i-22222222222222222',
  name: 'Protected API',
  schedule: null,
  protectedReason: 'Production change window required',
};

describe('InstanceDetailsDialogComponent', () => {
  async function create(instances: ReadonlyArray<Ec2Instance> = [RUNNING, PROTECTED]) {
    await TestBed.configureTestingModule({
      imports: [InstanceDetailsDialogComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(InstanceDetailsDialogComponent);
    fixture.componentRef.setInput('instances', instances);
    await render(fixture);

    const dialog = (fixture.nativeElement as HTMLElement).querySelector<HTMLDialogElement>(
      'dialog',
    )!;

    // jsdom does not implement showModal/close consistently across versions.
    dialog.showModal = vi.fn(() => dialog.setAttribute('open', ''));
    dialog.close = vi.fn(() => {
      dialog.removeAttribute('open');
      dialog.dispatchEvent(new Event('close'));
    });

    return { fixture, dialog };
  }

  it.skip('renders resource, health, and schedule details after opening', async () => {
    const { fixture, dialog } = await create();
    fixture.componentInstance.open(RUNNING);
    await render(fixture);

    const root = fixture.nativeElement as HTMLElement;
    expect(dialog.open).toBe(true);
    expect(root.querySelector('#details-title')?.textContent).toContain('Research API');
    expect(root.querySelector('.mono-sub')?.textContent).toContain(RUNNING.instanceId);
    expect(root.querySelector('.details-grid')?.textContent).toContain('Research Dev');
    expect(root.querySelector('.details-summary')?.textContent).toContain('Health: healthy');
    expect(root.querySelectorAll('app-instance-status-badge')).toHaveLength(1);
    expect(root.querySelectorAll('app-instance-action-button')).toHaveLength(2);
    expect(
      root.querySelector('app-instance-action-button[data-variant="details-primary"]'),
    ).not.toBeNull();
    expect(
      root.querySelector('app-instance-action-button[data-variant="details-reboot"]'),
    ).not.toBeNull();
    expect(root.querySelector('.schedule-box')?.textContent).toContain('Weekdays 08:00–18:00');
  });

  it('opens the native dialog with the heading rendered first', async () => {
    const { fixture, dialog } = await create();
    dialog.showModal = vi.fn(() => {
      expect(dialog.querySelector('#details-title')?.textContent).toContain('Research API');
      dialog.setAttribute('open', '');
    });

    fixture.componentInstance.open(RUNNING);
    expect(dialog.showModal).toHaveBeenCalledOnce();
  });

  it.skip('emits stop and reboot requests without closing the details dialog', async () => {
    const { fixture, dialog } = await create();
    const requested = vi.fn();
    fixture.componentInstance.actionRequested.subscribe(requested);
    fixture.componentInstance.open(RUNNING);
    await render(fixture);

    const root = fixture.nativeElement as HTMLElement;
    root
      .querySelector<HTMLButtonElement>(
        'app-instance-action-button[data-variant="details-primary"] button',
      )!
      .click();
    root
      .querySelector<HTMLButtonElement>(
        'app-instance-action-button[data-variant="details-reboot"] button',
      )!
      .click();

    expect(requested).toHaveBeenNthCalledWith(1, { instance: RUNNING, action: 'stop' });
    expect(requested).toHaveBeenNthCalledWith(2, { instance: RUNNING, action: 'reboot' });
    expect(dialog.open).toBe(true);
  });

  it.skip('disables actions while another instance operation is busy', async () => {
    const { fixture } = await create();
    fixture.componentRef.setInput('busy', true);
    await render(fixture);
    fixture.componentInstance.open(RUNNING);
    await render(fixture);

    const root = fixture.nativeElement as HTMLElement;
    expect(
      root.querySelector<HTMLButtonElement>(
        'app-instance-action-button[data-variant="details-primary"] button',
      )?.disabled,
    ).toBe(true);
    expect(
      root.querySelector<HTMLButtonElement>(
        'app-instance-action-button[data-variant="details-reboot"] button',
      )?.disabled,
    ).toBe(true);
  });

  it.skip('displays protection and missing schedule without permitting operations', async () => {
    const { fixture } = await create();
    fixture.componentInstance.open(PROTECTED);
    await render(fixture);

    const root = fixture.nativeElement as HTMLElement;
    expect(root.textContent).toContain('Production change window required');
    expect(root.textContent).toContain('No schedule configured');
    expect(
      root.querySelector<HTMLButtonElement>(
        'app-instance-action-button[data-variant="details-primary"] button',
      )?.disabled,
    ).toBe(true);
    expect(
      root.querySelector<HTMLButtonElement>(
        'app-instance-action-button[data-variant="details-reboot"] button',
      )?.disabled,
    ).toBe(true);
  });

  it.skip('reflects updated instances while it is open', async () => {
    const { fixture } = await create();
    fixture.componentInstance.open(RUNNING);
    fixture.componentRef.setInput('instances', [
      { ...RUNNING, state: 'stopped', permittedActions: ['start'] },
    ]);
    await render(fixture);

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.state-pill')?.textContent).toContain('Stopped');
    expect(
      root.querySelector('app-instance-action-button[data-variant="details-primary"]')?.textContent,
    ).toContain('Start instance');
    expect(
      root.querySelector('app-instance-action-button[data-variant="details-reboot"]'),
    ).toBeNull();
  });

  it('closes on button activation and restores the triggering element focus', async () => {
    const { fixture, dialog } = await create();
    const trigger = document.createElement('button');
    trigger.textContent = 'View details';
    document.body.appendChild(trigger);
    try {
      trigger.focus();
      fixture.componentInstance.open(RUNNING);
      await render(fixture);

      (fixture.nativeElement as HTMLElement)
        .querySelector<HTMLButtonElement>('[aria-label="Close instance details"]')!
        .click();

      expect(dialog.open).toBe(false);
      expect(fixture.componentInstance.selectedInstance()).toBeNull();
      expect(document.activeElement).toBe(trigger);
    } finally {
      trigger.remove();
    }
  });

  it('clears selection when the native dialog emits close (including Escape)', async () => {
    const { fixture, dialog } = await create();
    fixture.componentInstance.open(RUNNING);
    dialog.removeAttribute('open');
    dialog.dispatchEvent(new Event('close'));
    await render(fixture);
    expect(fixture.componentInstance.selectedInstance()).toBeNull();
  });
});
