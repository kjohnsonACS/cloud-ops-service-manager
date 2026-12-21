import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';

import { Ec2Instance, InstanceAction } from '../../models/instance.model';
import {
  InstanceActionButtonComponent,
  InstanceActionButtonVariant,
} from './instance-action-button.component';

/** Flush signal-input updates through the component and its OnPush children. */
async function render(fixture: ComponentFixture<InstanceActionButtonComponent>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

const RUNNING: Ec2Instance = {
  key: '111111111111/us-east-1/i-1',
  instanceId: 'i-1',
  name: 'Research API',
  accountName: 'Research Dev',
  accountId: '111111111111',
  region: 'us-east-1',
  environment: 'Development',
  owner: 'Research',
  state: 'running',
  health: 'healthy',
  schedule: null,
  permittedActions: ['stop', 'reboot'],
  protectedReason: null,
  lastChanged: '2026-12-01T10:00:00Z',
};

const STOPPED: Ec2Instance = {
  ...RUNNING,
  state: 'stopped',
  permittedActions: ['start'],
};

describe('InstanceActionButtonComponent', () => {
  async function create(
    instance: Ec2Instance = RUNNING,
    action: InstanceAction = 'stop',
    variant: InstanceActionButtonVariant = 'table',
    busy = false,
  ) {
    await TestBed.configureTestingModule({
      imports: [InstanceActionButtonComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(InstanceActionButtonComponent);
    fixture.componentRef.setInput('instance', instance);
    fixture.componentRef.setInput('action', action);
    fixture.componentRef.setInput('variant', variant);
    fixture.componentRef.setInput('busy', busy);
    await render(fixture);

    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'button',
    )!;
    return { fixture, button };
  }

  it('uses the compact desktop treatment and instance-specific accessible name', async () => {
    const { fixture, button } = await create();
    expect(button.classList.contains('button-table')).toBe(true);
    expect(button.getAttribute('aria-label')).toBe('Stop Research API');
    expect(button.textContent?.trim()).toBe('Stop');
    expect((fixture.nativeElement as HTMLElement).getAttribute('data-variant')).toBe('table');
  });

  it('renders the mobile variant and Start label', async () => {
    const { fixture, button } = await create(STOPPED, 'start', 'mobile');
    expect(button.classList.contains('button-primary')).toBe(true);
    expect(button.getAttribute('aria-label')).toBe('Start Research API');
    expect(button.textContent?.trim()).toBe('Start');
    expect((fixture.nativeElement as HTMLElement).getAttribute('data-variant')).toBe('mobile');
  });

  it('retains separate primary and reboot labels for the details dialog', async () => {
    const { fixture, button } = await create(RUNNING, 'stop', 'details-primary');
    expect(button.classList.contains('button-primary')).toBe(true);
    expect(button.textContent?.trim()).toBe('Stop instance');
    expect(button.getAttribute('aria-label')).toBeNull();

    fixture.componentRef.setInput('variant', 'details-reboot');
    fixture.componentRef.setInput('action', 'reboot');
    await render(fixture);
    expect(button.classList.contains('button-warning')).toBe(true);
    expect(button.textContent?.trim()).toBe('Reboot');
  });

  it('emits the instance and permitted action exactly once on click', async () => {
    const { fixture, button } = await create(STOPPED, 'start', 'mobile');
    const requested = vi.fn();
    fixture.componentInstance.actionRequested.subscribe(requested);
    button.click();
    expect(requested).toHaveBeenCalledOnce();
    expect(requested).toHaveBeenCalledWith({ instance: STOPPED, action: 'start' });
  });

  it('disables and guards against requests when any operation is busy', async () => {
    const { fixture, button } = await create(RUNNING, 'stop', 'table', true);
    const requested = vi.fn();
    fixture.componentInstance.actionRequested.subscribe(requested);
    expect(button.disabled).toBe(true);
    button.click();
    fixture.componentInstance.requestAction();
    expect(requested).not.toHaveBeenCalled();
  });

  it('blocks protected resources even when permission lists the action', async () => {
    const { fixture, button } = await create({
      ...RUNNING,
      protectedReason: 'Change window required',
    });
    const requested = vi.fn();
    fixture.componentInstance.actionRequested.subscribe(requested);
    expect(button.disabled).toBe(true);
    fixture.componentInstance.requestAction();
    expect(requested).not.toHaveBeenCalled();
  });

  it('blocks actions without permission and incompatible instance states', async () => {
    const { fixture, button } = await create({
      ...RUNNING,
      permittedActions: [],
    });
    expect(button.disabled).toBe(true);
    fixture.componentRef.setInput('instance', STOPPED);
    await render(fixture);
    // 'stop' is not valid for a stopped instance.
    expect(button.disabled).toBe(true);
  });

  it('revalidates state, action, and busy inputs reactively', async () => {
    const { fixture, button } = await create();
    const requested = vi.fn();
    fixture.componentInstance.actionRequested.subscribe(requested);
    fixture.componentRef.setInput('instance', STOPPED);
    await render(fixture);
    expect(button.disabled).toBe(true);
    fixture.componentInstance.requestAction();
    expect(requested).not.toHaveBeenCalled();

    fixture.componentRef.setInput('action', 'start');
    await render(fixture);
    expect(button.disabled).toBe(false);
    expect(button.getAttribute('aria-label')).toBe('Start Research API');
    button.click();
    expect(requested).toHaveBeenCalledOnce();
    expect(requested).toHaveBeenCalledWith({ instance: STOPPED, action: 'start' });
  });
});
