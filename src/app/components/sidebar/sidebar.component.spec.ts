import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';

import { SidebarComponent } from './sidebar.component';
import { PortalView } from '../../models/instance.model';

describe('SidebarComponent', () => {
  async function create(
    view: PortalView = 'overview',
    instanceCount = 12,
  ) {
    TestBed.configureTestingModule({
      imports: [SidebarComponent],
    });

    const fixture = TestBed.createComponent(SidebarComponent);

    fixture.componentRef.setInput('view', view);
    fixture.componentRef.setInput('instanceCount', instanceCount);

    await fixture.whenStable();

    return fixture;
  }

  it('marks only the active view as current', async () => {
    const fixture = await create('instances');

    const buttons = Array.from(
      fixture.nativeElement.querySelectorAll('.nav-link'),
    ) as HTMLButtonElement[];

    expect(
      buttons.map(button => button.getAttribute('aria-current')),
    ).toEqual([null, 'page', null]);
  });

  it('emits the requested view without changing its input', async () => {
    const fixture = await create('overview');
    const onSelected = vi.fn();

    fixture.componentInstance.viewSelected.subscribe(onSelected);

    const navLinks = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>('.nav-link');

    const activityButton = Array.from(navLinks).find(
      button => button.textContent?.includes('Activity'),
    ) as HTMLButtonElement;

    activityButton.click();

    expect(onSelected).toHaveBeenCalledWith('activity');

    expect(fixture.componentInstance.view()).toBe('overview');
  });

  it('renders and updates the accessible instance count', async () => {
    const fixture = await create('overview', 4);

    const count = fixture.nativeElement.querySelector(
      '.nav-count',
    ) as HTMLElement;

    expect(count.textContent?.trim()).toBe('4');

    fixture.componentRef.setInput('instanceCount', 9);
    await fixture.whenStable();

    expect(count.textContent?.trim()).toBe('9');

    const instancesButton =
      fixture.nativeElement.querySelectorAll('.nav-link')[1] as HTMLButtonElement;

    expect(instancesButton.textContent)
      .toContain('9 accessible instances');
  });

  it('shows illustrative user data without a fake profile button', async () => {
    const fixture = await create();

    fixture.componentRef.setInput('userName', 'Example user');
    fixture.componentRef.setInput('userInitials', 'EU');

    await fixture.whenStable();

    const profile = fixture.nativeElement.querySelector(
      '.sidebar-profile',
    ) as HTMLElement;

    expect(profile.textContent).toContain('Example user');
    expect(profile.textContent).toContain('EU');
    expect(profile.querySelector('button')).toBeNull();
  });
});
