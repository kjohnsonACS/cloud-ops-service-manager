import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { Ec2Instance } from '../../models/instance.model';
import { InstanceTableComponent } from './instance-table.component';

/** Flush signal-input updates through the component and its OnPush children. */
async function render(fixture: ComponentFixture<InstanceTableComponent>): Promise<void> {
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

const PROTECTED: Ec2Instance = {
  ...RUNNING,
  key: '333333333333:us-east-2:i-prod',
  instanceId: 'i-prod',
  name: 'Protected Prod',
  accountName: 'Research Prod',
  accountId: '333333333333',
  region: 'us-east-2',
  permittedActions: [],
  protectedReason: 'Production resource',
};

const FIXTURES: ReadonlyArray<Ec2Instance> = [RUNNING, STOPPED, PROTECTED];

describe('InstanceTableComponent', () => {
  async function create(instances: ReadonlyArray<Ec2Instance> = FIXTURES) {
    await TestBed.configureTestingModule({
      imports: [InstanceTableComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(InstanceTableComponent);
    fixture.componentRef.setInput('instances', instances);
    await render(fixture);
    return fixture;
  }

  it('renders a semantic table with one row per instance in incoming order', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    const rows = root.querySelectorAll<HTMLTableRowElement>('.instance-table tbody tr');

    expect(rows).toHaveLength(3);
    expect(rows[0].textContent).toContain('Alpha API');
    expect(rows[1].textContent).toContain('Beta Worker');
    expect(rows[2].textContent).toContain('Protected Prod');
    expect(root.querySelectorAll('th[scope="col"]')).toHaveLength(6);
    expect(root.querySelectorAll('app-instance-action-button')).toHaveLength(2);
    expect(root.querySelector('.instance-table caption')?.textContent).toContain(
      'Accessible EC2 instances',
    );
  });

  it('displays schedule and state details from the supplied data', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    const rows = root.querySelectorAll<HTMLTableRowElement>('.instance-table tbody tr');

    expect(rows[0].textContent).toContain('Research Dev');
    expect(rows[0].textContent).toContain('us-east-1');
    expect(rows[0].textContent).toContain('Weekdays 8 AM–6 PM');
    expect(rows[0].textContent).toContain('America/New_York');
    expect(rows[0].textContent).toContain('Stop at 6 PM');
    expect(rows[0].querySelector('.state-pill')?.classList.contains('is-running')).toBe(true);
    expect(rows[0].querySelectorAll('app-instance-status-badge')).toHaveLength(1);
    expect(rows[1].textContent).toContain('Not scheduled');
    expect(rows[1].textContent).toContain('Manual control');
    expect(rows[1].querySelector('.state-pill')?.classList.contains('is-stopped')).toBe(true);
  });

  it('emits details for either instance-name or chevron click', async () => {
    const fixture = await create();
    const onDetails = vi.fn();
    fixture.componentInstance.detailsRequested.subscribe(onDetails);
    const root = fixture.nativeElement as HTMLElement;

    root.querySelector<HTMLButtonElement>('.instance-table .instance-name')!.click();
    root.querySelector<HTMLButtonElement>('[aria-label="View details for Beta Worker"]')!.click();

    expect(onDetails).toHaveBeenNthCalledWith(1, RUNNING);
    expect(onDetails).toHaveBeenNthCalledWith(2, STOPPED);
  });

  it('emits permitted Start and Stop requests', async () => {
    const fixture = await create();
    const onAction = vi.fn();
    fixture.componentInstance.actionRequested.subscribe(onAction);
    const root = fixture.nativeElement as HTMLElement;

    root
      .querySelector<HTMLButtonElement>('app-instance-action-button [aria-label="Stop Alpha API"]')!
      .click();
    root
      .querySelector<HTMLButtonElement>(
        'app-instance-action-button [aria-label="Start Beta Worker"]',
      )!
      .click();

    expect(onAction).toHaveBeenNthCalledWith(1, { instance: RUNNING, action: 'stop' });
    expect(onAction).toHaveBeenNthCalledWith(2, { instance: STOPPED, action: 'start' });
  });

  it('shows Read-only when there are no permitted operations', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    const rows = root.querySelectorAll<HTMLTableRowElement>('.instance-table tbody tr');

    expect(rows[2].querySelector('.read-only-label')?.textContent?.trim()).toBe('Read-only');
    expect(rows[2].querySelector('.button-table')).toBeNull();
  });

  it('disables actions when another instance operation is busy', async () => {
    const fixture = await create();
    const onAction = vi.fn();
    fixture.componentInstance.actionRequested.subscribe(onAction);
    fixture.componentRef.setInput('busyKey', STOPPED.key);
    await render(fixture);

    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      'app-instance-action-button [aria-label="Stop Alpha API"]',
    );
    expect(button?.disabled).toBe(true);

    button?.click();
    expect(onAction).not.toHaveBeenCalled();
    // Programmatic/stale input guards are covered by InstanceActionButtonComponent tests.
  });

  it('updates rows when its parent supplies a new array', async () => {
    const fixture = await create();
    fixture.componentRef.setInput('instances', [STOPPED]);
    await render(fixture);
    const root = fixture.nativeElement as HTMLElement;

    const rows = root.querySelectorAll<HTMLTableRowElement>('.instance-table tbody tr');
    expect(rows).toHaveLength(1);
    expect(rows[0].textContent).toContain('Beta Worker');
  });
});
