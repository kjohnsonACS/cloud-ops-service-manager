import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';

import { Ec2Instance } from '../../models/instance.model';
import { ConfirmActionDialogComponent } from './confirm-action-dialog.component';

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

const STOPPED: Ec2Instance = {
  ...RUNNING,
  key: '111111111111/us-east-1/i-22222222222222222',
  instanceId: 'i-22222222222222222',
  name: 'Build Runner',
  state: 'stopped',
  schedule: null,
  permittedActions: ['start'],
};

const PROTECTED: Ec2Instance = {
  ...RUNNING,
  key: '111111111111/us-east-1/i-33333333333333333',
  instanceId: 'i-33333333333333333',
  name: 'Production DB',
  protectedReason: 'Approval required',
};

describe('ConfirmActionDialogComponent', () => {
  async function create(instances: ReadonlyArray<Ec2Instance> = [RUNNING, STOPPED, PROTECTED]) {
    await TestBed.configureTestingModule({
      imports: [ConfirmActionDialogComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(ConfirmActionDialogComponent);
    fixture.componentRef.setInput('instances', instances);
    await fixture.whenStable();

    const dialog = (fixture.nativeElement as HTMLElement).querySelector<HTMLDialogElement>(
      'dialog',
    )!;

    // jsdom's native dialog support varies; simulate the browser's close event.
    dialog.showModal = vi.fn(() => dialog.setAttribute('open', ''));
    dialog.close = vi.fn(() => {
      dialog.removeAttribute('open');
      dialog.dispatchEvent(new Event('close'));
    });

    return { fixture, dialog };
  }

  it('renders a Stop confirmation with account and schedule warning', async () => {
    const { fixture, dialog } = await create();
    fixture.componentInstance.open(RUNNING, 'stop');
    await fixture.whenStable();

    const root = fixture.nativeElement as HTMLElement;
    expect(dialog.open).toBe(true);
    expect(root.querySelector('#confirm-title')?.textContent).toContain('Stop instance?');
    expect(root.querySelector('#confirm-message')?.textContent).toContain('Research API');
    expect(root.querySelector('#confirm-message')?.textContent).toContain('Research Dev');
    expect(root.querySelector('.confirm-note')?.textContent).toContain('Weekdays 08:00–18:00');
    // expect(root.querySelector('.callout-demo')?.textContent)!.toContain('No AWS account');
  });

  it('emits one confirmed Stop action, then closes the dialog', async () => {
    const { fixture, dialog } = await create();
    const onConfirmed = vi.fn();
    fixture.componentInstance.confirmed.subscribe(onConfirmed);

    fixture.componentInstance.open(RUNNING, 'stop');
    await fixture.whenStable();

    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('.button-primary')!
      .click();

    expect(onConfirmed).toHaveBeenCalledOnce();
    expect(onConfirmed).toHaveBeenCalledWith({
      instance: RUNNING,
      action: 'stop',
    });
    expect(dialog.open).toBe(false);
    expect(fixture.componentInstance.request()).toBeNull();
  });

  it('supports Start and Reboot using the same component', async () => {
    const { fixture } = await create();
    const onConfirmed = vi.fn();
    fixture.componentInstance.confirmed.subscribe(onConfirmed);

    fixture.componentInstance.open(STOPPED, 'start');
    await fixture.whenStable();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('#confirm-title')?.textContent,
    ).toContain('Start instance?');
    fixture.componentInstance.confirm();

    fixture.componentInstance.open(RUNNING, 'reboot');
    await fixture.whenStable();
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('#confirm-title')?.textContent,
    ).toContain('Reboot instance?');
    fixture.componentInstance.confirm();

    expect(onConfirmed).toHaveBeenNthCalledWith(1, { instance: STOPPED, action: 'start' });
    expect(onConfirmed).toHaveBeenNthCalledWith(2, { instance: RUNNING, action: 'reboot' });
  });

  it('closes on Cancel without emitting any action', async () => {
    const { fixture, dialog } = await create();
    const onConfirmed = vi.fn();
    fixture.componentInstance.confirmed.subscribe(onConfirmed);

    fixture.componentInstance.open(RUNNING, 'stop');
    await fixture.whenStable();
    (fixture.nativeElement as HTMLElement)
      .querySelector<HTMLButtonElement>('.button-quiet')!
      .click();

    expect(dialog.open).toBe(false);
    expect(onConfirmed).not.toHaveBeenCalled();
  });

  it('blocks protected or disallowed operations before opening', async () => {
    const { fixture, dialog } = await create();

    fixture.componentInstance.open(PROTECTED, 'stop');
    fixture.componentInstance.open(STOPPED, 'stop');
    fixture.componentInstance.open(RUNNING, 'start');
    fixture.componentInstance.open({ ...RUNNING, key: 'missing' }, 'stop');

    expect(dialog.showModal).not.toHaveBeenCalled();
    expect(fixture.componentInstance.request()).toBeNull();
  });

  it('disables Confirm if another operation becomes busy', async () => {
    const { fixture, dialog } = await create();
    const onConfirmed = vi.fn();
    fixture.componentInstance.confirmed.subscribe(onConfirmed);

    fixture.componentInstance.open(RUNNING, 'stop');
    fixture.componentRef.setInput('busy', true);
    await fixture.whenStable();

    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '.button-primary',
    )!;
    expect(button.disabled).toBe(true);
    fixture.componentInstance.confirm();
    expect(onConfirmed).not.toHaveBeenCalled();
    expect(dialog.open).toBe(true);
  });

  it('disables Confirm if permissions or instance state change while open', async () => {
    const { fixture } = await create();
    const onConfirmed = vi.fn();
    fixture.componentInstance.confirmed.subscribe(onConfirmed);

    fixture.componentInstance.open(RUNNING, 'stop');
    fixture.componentRef.setInput('instances', [
      { ...RUNNING, state: 'stopped', permittedActions: ['start'] },
    ]);
    await fixture.whenStable();

    expect(
      (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.button-primary')
        ?.disabled,
    ).toBe(true);
    fixture.componentInstance.confirm();
    expect(onConfirmed).not.toHaveBeenCalled();
  });

  it('shows an unavailable message if the selected instance disappears', async () => {
    const { fixture } = await create();
    fixture.componentInstance.open(RUNNING, 'stop');
    fixture.componentRef.setInput('instances', []);
    await fixture.whenStable();

    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('#confirm-title')?.textContent).toContain('Instance unavailable');
    expect(root.querySelector('#confirm-message')?.textContent).toContain('no longer');
    expect(root.querySelector<HTMLButtonElement>('.button-primary')).toBeNull();
  });

  it('restores focus to the originating button when closed, including Escape', async () => {
    const { fixture, dialog } = await create();
    const trigger = document.createElement('button');
    trigger.textContent = 'Stop instance';
    document.body.appendChild(trigger);

    try {
      trigger.focus();
      fixture.componentInstance.open(RUNNING, 'stop');
      dialog.removeAttribute('open');
      dialog.dispatchEvent(new Event('close')); // Simulates native Escape closure.
      await fixture.whenStable();

      expect(fixture.componentInstance.request()).toBeNull();
      expect(document.activeElement).toBe(trigger);
    } finally {
      trigger.remove();
    }
  });

  it('does not open a second confirmation while already open', async () => {
    const { fixture, dialog } = await create();
    fixture.componentInstance.open(RUNNING, 'stop');
    fixture.componentInstance.open(STOPPED, 'start');

    expect(dialog.showModal).toHaveBeenCalledOnce();
    expect(fixture.componentInstance.request()?.action).toBe('stop');
  });
});
