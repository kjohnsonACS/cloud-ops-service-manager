import { ComponentFixture, TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { Ec2Instance } from '../../models/instance.model';
import {
  DEFAULT_INSTANCE_DIRECTORY_FILTERS,
  InstanceDirectoryFilters,
} from '../../models/instance-directory.model';
import { InstanceDirectoryComponent } from './instance-directory.component';

// TEST ONLY — these fixtures are not imported from the application demo repository.
/** Flush signal-input updates through the component and its OnPush children. */
async function render(fixture: ComponentFixture<InstanceDirectoryComponent>): Promise<void> {
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
}

const INSTANCES: ReadonlyArray<Ec2Instance> = [
  {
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
    schedule: null,
    permittedActions: ['stop', 'reboot'],
    protectedReason: null,
    lastChanged: '2026-12-01T10:00:00Z',
  },
  {
    key: '222222222222:us-west-2:i-beta',
    instanceId: 'i-beta',
    name: 'Beta Worker',
    accountName: 'Analytics Dev',
    accountId: '222222222222',
    region: 'us-west-2',
    environment: 'Development',
    owner: 'Analytics',
    state: 'stopped',
    health: 'offline',
    schedule: null,
    permittedActions: ['start'],
    protectedReason: null,
    lastChanged: '2026-12-01T10:00:00Z',
  },
  {
    key: '333333333333:us-east-2:i-gamma',
    instanceId: 'i-gamma',
    name: 'Gamma Production',
    accountName: 'Research Prod',
    accountId: '333333333333',
    region: 'us-east-2',
    environment: 'Production',
    owner: 'Research',
    state: 'running',
    health: 'healthy',
    schedule: null,
    permittedActions: [],
    protectedReason: 'Protected production instance',
    lastChanged: '2026-12-01T10:00:00Z',
  },
];

describe('InstanceDirectoryComponent', () => {
  async function create(filters: InstanceDirectoryFilters = DEFAULT_INSTANCE_DIRECTORY_FILTERS) {
    await TestBed.configureTestingModule({
      imports: [InstanceDirectoryComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(InstanceDirectoryComponent);
    fixture.componentRef.setInput('instances', INSTANCES);
    fixture.componentRef.setInput('view', 'instances');
    fixture.componentRef.setInput('filters', filters);
    await render(fixture);
    return fixture;
  }

  it('renders each instance in the desktop table and mobile cards', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelectorAll('.instance-table tbody tr').length).toBe(3);
    expect(root.querySelectorAll('.instance-mobile-card').length).toBe(3);
    expect(root.querySelector('.results-count')?.textContent).toContain('3 of 3 instances');
  });

  it('emits a filter change when the user types without mutating its input', async () => {
    const fixture = await create();
    const onFilterChange = vi.fn();
    fixture.componentInstance.filtersChange.subscribe(onFilterChange);

    const search = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      '#instance-search',
    );
    expect(search).not.toBeNull();
    search!.value = 'beta';
    search!.dispatchEvent(new Event('input', { bubbles: true }));

    expect(onFilterChange).toHaveBeenCalledWith({
      ...DEFAULT_INSTANCE_DIRECTORY_FILTERS,
      search: 'beta',
    });
    expect(fixture.componentInstance.filters().search).toBe('');
  });

  it('filters by state, account and search and sorts predictably', async () => {
    const fixture = await create({
      search: 'research',
      account: 'all',
      state: 'running',
      sort: 'name',
    });

    let names = fixture.componentInstance.filteredInstances().map((instance) => instance.name);
    expect(names).toEqual(['Alpha API', 'Gamma Production']);

    fixture.componentRef.setInput('filters', {
      search: '',
      account: 'Analytics Dev',
      state: 'all',
      sort: 'name',
    });
    await render(fixture);
    names = fixture.componentInstance.filteredInstances().map((instance) => instance.name);
    expect(names).toEqual(['Beta Worker']);

    fixture.componentRef.setInput('filters', {
      ...DEFAULT_INSTANCE_DIRECTORY_FILTERS,
      sort: 'account',
    });
    await render(fixture);
    names = fixture.componentInstance.filteredInstances().map((instance) => instance.name);
    expect(names).toEqual(['Beta Worker', 'Alpha API', 'Gamma Production']);
  });

  it('emits the chosen instance and permitted action', async () => {
    const fixture = await create();
    const onAction = vi.fn();
    const onDetails = vi.fn();
    fixture.componentInstance.actionRequested.subscribe(onAction);
    fixture.componentInstance.detailsRequested.subscribe(onDetails);

    const root = fixture.nativeElement as HTMLElement;
    const stop = root.querySelector<HTMLButtonElement>(
      'app-instance-table app-instance-action-button [aria-label="Stop Alpha API"]',
    );
    expect(stop).not.toBeNull();
    stop!.click();
    expect(onAction).toHaveBeenCalledWith({ instance: INSTANCES[0], action: 'stop' });

    const details = root.querySelector<HTMLButtonElement>(
      '[aria-label="View details for Alpha API"]',
    );
    expect(details).not.toBeNull();
    details!.click();
    expect(onDetails).toHaveBeenCalledWith(INSTANCES[0]);
  });

  it('forwards details and action events from mobile cards', async () => {
    const fixture = await create();
    const onAction = vi.fn();
    const onDetails = vi.fn();
    fixture.componentInstance.actionRequested.subscribe(onAction);
    fixture.componentInstance.detailsRequested.subscribe(onDetails);

    const root = fixture.nativeElement as HTMLElement;
    const card = root.querySelector<HTMLElement>('app-instance-mobile-card');
    expect(card).not.toBeNull();
    card!.querySelector<HTMLButtonElement>('.instance-name')!.click();
    card!
      .querySelector<HTMLButtonElement>('app-instance-action-button [aria-label="Stop Alpha API"]')!
      .click();

    expect(onDetails).toHaveBeenCalledWith(INSTANCES[0]);
    expect(onAction).toHaveBeenCalledWith({
      instance: INSTANCES[0],
      action: 'stop',
    });
  });

  it('disables instance actions while any operation is busy', async () => {
    const fixture = await create();
    fixture.componentRef.setInput('busyKey', INSTANCES[1].key);
    await render(fixture);
    const root = fixture.nativeElement as HTMLElement;
    const stop = root.querySelector<HTMLButtonElement>(
      'app-instance-table app-instance-action-button [aria-label="Stop Alpha API"]',
    );
    expect(stop?.disabled).toBe(true);
  });

  it('shows an accessible empty state and emits a reset request', async () => {
    const fixture = await create({
      ...DEFAULT_INSTANCE_DIRECTORY_FILTERS,
      search: 'no matching instances',
    });
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.empty-state')?.textContent).toContain('No matching instances');
    const onFilterChange = vi.fn();
    fixture.componentInstance.filtersChange.subscribe(onFilterChange);
    const clear = root.querySelector<HTMLButtonElement>('.empty-state button');
    expect(clear).not.toBeNull();
    clear!.click();
    expect(onFilterChange).toHaveBeenCalledWith(DEFAULT_INSTANCE_DIRECTORY_FILTERS);
  });
});
