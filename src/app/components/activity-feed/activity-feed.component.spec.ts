import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';

import { ActivityEvent } from '../../models/instance.model';

import { ActivityFeedComponent, ActivityFeedMode } from './activity-feed.component';

const EVENTS: ReadonlyArray<ActivityEvent> = [
  {
    id: 'event-1',
    instanceKey: 'account/region/i-1',
    instanceName: 'api-server',
    accountName: 'Dev',
    actor: 'Alex',
    action: 'start',
    occurredAt: '2026-12-10T08:00:00Z',
    result: 'Completed',
  },
  {
    id: 'event-2',
    instanceKey: 'account/region/i-2',
    instanceName: 'data-worker',
    accountName: 'QA',
    actor: 'Schedule',
    action: 'stop',
    occurredAt: '2026-12-10T09:00:00Z',
    result: 'Completed',
  },
  {
    id: 'event-3',
    instanceKey: 'account/region/i-3',
    instanceName: 'build-runner',
    accountName: 'Dev',
    actor: 'Taylor',
    action: 'reboot',
    occurredAt: '2026-12-10T10:00:00Z',
    result: 'Failed',
  },
  {
    id: 'event-4',
    instanceKey: 'account/region/i-4',
    instanceName: 'reporting-api',
    accountName: 'Prod',
    actor: 'Schedule',
    action: 'start',
    occurredAt: '2026-12-10T11:00:00Z',
    result: 'Completed',
  },
];

describe('ActivityFeedComponent', () => {
  async function create(
    mode: ActivityFeedMode = 'preview',
    events: ReadonlyArray<ActivityEvent> = EVENTS,
  ) {
    await TestBed.configureTestingModule({
      imports: [ActivityFeedComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(ActivityFeedComponent);

    fixture.componentRef.setInput('events', events);
    fixture.componentRef.setInput('mode', mode);

    await fixture.whenStable();

    return fixture;
  }

  it('shows the first three events in preview mode', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;

    const rows = root.querySelectorAll<HTMLElement>('.activity-row');

    expect(rows).toHaveLength(3);

    expect(rows[0].textContent).toContain('api-server');
    expect(rows[1].textContent).toContain('data-worker');
    expect(rows[2].textContent).toContain('build-runner');

    expect(root.textContent).not.toContain('reporting-api');
  });

  it('shows all events in full mode', async () => {
    const fixture = await create('full');
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelectorAll('.activity-row')).toHaveLength(4);

    expect(root.querySelector('.text-action')).toBeNull();
  });

  it('emits a navigation request without changing mode', async () => {
    const fixture = await create();
    const onViewAll = vi.fn();

    fixture.componentInstance.viewAllRequested.subscribe(onViewAll);

    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '.text-action',
    );

    expect(button).not.toBeNull();

    button?.click();

    expect(onViewAll).toHaveBeenCalledOnce();

    expect(fixture.componentInstance.mode()).toBe('preview');
  });

  it('updates when new activity events arrive', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;

    fixture.componentRef.setInput('previewLimit', 2);

    await fixture.whenStable();

    expect(root.querySelectorAll('.activity-row')).toHaveLength(2);

    fixture.componentRef.setInput('events', [EVENTS[0]]);

    await fixture.whenStable();

    expect(root.querySelectorAll('.activity-row')).toHaveLength(1);
  });

  it('renders an empty state', async () => {
    const fixture = await create('full', []);
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelectorAll('.activity-row')).toHaveLength(0);

    expect(root.querySelector('.activity-empty')?.textContent).toContain('No activity available.');
  });

  it('displays failed results and timestamps correctly', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;

    const rows = root.querySelectorAll<HTMLElement>('.activity-row');

    expect(rows[2].querySelector('.activity-success')?.textContent?.trim()).toBe('Failed');

    expect(rows[2].querySelector('.activity-success')?.classList.contains('is-failed')).toBe(true);

    expect(rows[0].querySelector('time')?.getAttribute('datetime')).toBe('2026-12-10T08:00:00Z');
  });
});
