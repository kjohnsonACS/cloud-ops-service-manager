import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';

import { PortalView } from '../../models/instance.model';
import { PageHeadingComponent } from './page-heading.component';

describe('PageHeadingComponent', () => {
  async function create(view: PortalView = 'overview', loading = false, busy = false) {
    await TestBed.configureTestingModule({
      imports: [PageHeadingComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(PageHeadingComponent);

    fixture.componentRef.setInput('view', view);
    fixture.componentRef.setInput('loading', loading);
    fixture.componentRef.setInput('busy', busy);

    await fixture.whenStable();

    return fixture;
  }

  it.each([
    [
      'overview',
      'Infrastructure overview',
      'Manage, monitor, and take action on the resources you can access.',
    ],
    ['instances', 'Your instances', 'Find and manage your accessible EC2 resources.'],
    [
      'activity',
      'Activity log',
      'A timeline of recent instance operations across your accessible resources.',
    ],
  ] as const)('shows the correct copy for %s', async (view, title, description) => {
    const fixture = await create(view);
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('h1')?.textContent?.trim()).toBe(title);

    expect(root.querySelector('.page-heading p')?.textContent?.trim()).toBe(description);
  });

  it('updates when the selected view changes', async () => {
    const fixture = await create('overview');
    const root = fixture.nativeElement as HTMLElement;

    fixture.componentRef.setInput('view', 'activity');

    await fixture.whenStable();

    expect(root.querySelector('h1')?.textContent?.trim()).toBe('Activity log');
  });

  it('emits a refresh request when enabled', async () => {
    const fixture = await create();
    const onRefresh = vi.fn();

    fixture.componentInstance.refreshRequested.subscribe(onRefresh);

    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '.refresh-button',
    );

    expect(button?.disabled).toBe(false);

    expect(button?.getAttribute('aria-label')).toBe('Refresh instance data');

    button?.click();

    expect(onRefresh).toHaveBeenCalledOnce();
  });

  it('disables Refresh while instances load', async () => {
    const fixture = await create('overview', true, false);
    const onRefresh = vi.fn();

    fixture.componentInstance.refreshRequested.subscribe(onRefresh);

    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '.refresh-button',
    );

    expect(button?.disabled).toBe(true);

    button?.click();
    fixture.componentInstance.requestRefresh();

    expect(onRefresh).not.toHaveBeenCalled();
  });

  it('disables Refresh while an operation is busy', async () => {
    const fixture = await create('overview', false, true);

    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '.refresh-button',
    );

    expect(button?.disabled).toBe(true);
  });

  it('re-enables Refresh when loading and busy clear', async () => {
    const fixture = await create('overview', true, true);
    const root = fixture.nativeElement as HTMLElement;

    fixture.componentRef.setInput('loading', false);
    await fixture.whenStable();

    expect(root.querySelector<HTMLButtonElement>('.refresh-button')?.disabled).toBe(true);

    fixture.componentRef.setInput('busy', false);
    await fixture.whenStable();

    expect(root.querySelector<HTMLButtonElement>('.refresh-button')?.disabled).toBe(false);
  });
});
