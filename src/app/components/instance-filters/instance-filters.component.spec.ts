import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';

import {
  DEFAULT_INSTANCE_DIRECTORY_FILTERS,
  InstanceDirectoryFilters,
} from '../../models/instance-directory.model';
import { InstanceFiltersComponent } from './instance-filters.component';

const ACCOUNTS = ['Analytics Dev', 'Research Dev'] as const;
const COUNTS = { all: 6, running: 3, stopped: 2, transitioning: 1 } as const;

describe('InstanceFiltersComponent', () => {
  async function create(filters: InstanceDirectoryFilters = DEFAULT_INSTANCE_DIRECTORY_FILTERS) {
    await TestBed.configureTestingModule({
      imports: [InstanceFiltersComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(InstanceFiltersComponent);
    fixture.componentRef.setInput('filters', filters);
    fixture.componentRef.setInput('accounts', ACCOUNTS);
    fixture.componentRef.setInput('counts', COUNTS);
    await fixture.whenStable();
    return fixture;
  }

  it('renders search, account, sort, state options and counts', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector<HTMLInputElement>('#instance-search')).not.toBeNull();
    expect(root.querySelectorAll<HTMLSelectElement>('select')).toHaveLength(2);
    expect(
      Array.from(root.querySelectorAll<HTMLOptionElement>('#account-filter option')).map(
        (option) => option.value,
      ),
    ).toEqual(['all', ...ACCOUNTS]);
    expect(
      Array.from(root.querySelectorAll<HTMLButtonElement>('.status-filter-group button')).map(
        (button) => button.textContent?.trim().replace(/\s+/g, ' '),
      ),
    ).toEqual(['All 6', 'Running 3', 'Stopped 2', 'In transition 1']);
  });

  it('emits an immutable search update without modifying the input', async () => {
    const fixture = await create();
    const onChange = vi.fn();
    fixture.componentInstance.filtersChange.subscribe(onChange);

    const search = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>(
      '#instance-search',
    )!;
    search.value = 'alpha';
    search.dispatchEvent(new Event('input', { bubbles: true }));

    expect(onChange).toHaveBeenCalledWith({
      ...DEFAULT_INSTANCE_DIRECTORY_FILTERS,
      search: 'alpha',
    });
    expect(fixture.componentInstance.filters().search).toBe('');
  });

  it('emits account and sort changes while preserving other fields', async () => {
    const fixture = await create({
      search: 'worker',
      account: 'all',
      state: 'stopped',
      sort: 'name',
    });
    const emitted: InstanceDirectoryFilters[] = [];
    fixture.componentInstance.filtersChange.subscribe((value) => emitted.push(value));

    const root = fixture.nativeElement as HTMLElement;
    const account = root.querySelector<HTMLSelectElement>('#account-filter')!;
    account.value = 'Analytics Dev';
    account.dispatchEvent(new Event('change', { bubbles: true }));

    const sort = root.querySelector<HTMLSelectElement>('#sort-order')!;
    sort.value = 'account';
    sort.dispatchEvent(new Event('change', { bubbles: true }));

    // Controlled component: until App supplies updated filters,
    // both events are based on the original input state.
    expect(emitted).toEqual([
      { search: 'worker', account: 'Analytics Dev', state: 'stopped', sort: 'name' },
      { search: 'worker', account: 'all', state: 'stopped', sort: 'account' },
    ]);
  });

  it('marks the active state and emits a state update', async () => {
    const fixture = await create({
      ...DEFAULT_INSTANCE_DIRECTORY_FILTERS,
      state: 'running',
    });
    const onChange = vi.fn();
    fixture.componentInstance.filtersChange.subscribe(onChange);
    const root = fixture.nativeElement as HTMLElement;

    const buttons = Array.from(
      root.querySelectorAll<HTMLButtonElement>('.status-filter-group button'),
    );
    expect(buttons.map((button) => button.getAttribute('aria-pressed'))).toEqual([
      'false',
      'true',
      'false',
      'false',
    ]);

    buttons[2].click();
    expect(onChange).toHaveBeenCalledWith({
      ...DEFAULT_INSTANCE_DIRECTORY_FILTERS,
      state: 'stopped',
    });
  });

  it('updates counts when the parent supplies new data', async () => {
    const fixture = await create();
    fixture.componentRef.setInput('counts', {
      all: 7,
      running: 4,
      stopped: 2,
      transitioning: 1,
    });
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.status-filter-group')?.textContent).toContain('Running 4');
  });
});
