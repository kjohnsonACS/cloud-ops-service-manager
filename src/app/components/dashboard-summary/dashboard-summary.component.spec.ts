import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { DashboardSummaryComponent } from './dashboard-summary.component';

describe('DashboardSummaryComponent', () => {
  async function create() {
    await TestBed.configureTestingModule({
      imports: [DashboardSummaryComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(DashboardSummaryComponent);

    fixture.componentRef.setInput('total', 12);
    fixture.componentRef.setInput('running', 7);
    fixture.componentRef.setInput('stopped', 4);
    fixture.componentRef.setInput('transitioning', 1);

    await fixture.whenStable();

    return fixture;
  }

  it('displays all four summary metrics', async () => {
    const fixture = await create();

    const root = fixture.nativeElement as HTMLElement;

    const labels = Array.from(
      root.querySelectorAll<HTMLElement>('.stat-top > span:first-child'),
    ).map((element) => element.textContent?.trim());

    const counts = Array.from(root.querySelectorAll<HTMLElement>('.stat-number')).map((element) =>
      element.textContent?.trim(),
    );

    expect(labels).toEqual(['Accessible instances', 'Running', 'Stopped', 'In transition']);

    expect(counts).toEqual(['12', '7', '4', '1']);
  });

  it('reacts when the parent supplies new counts', async () => {
    const fixture = await create();

    fixture.componentRef.setInput('running', 8);
    fixture.componentRef.setInput('transitioning', 0);

    await fixture.whenStable();

    const root = fixture.nativeElement as HTMLElement;

    const counts = Array.from(root.querySelectorAll<HTMLElement>('.stat-number')).map((element) =>
      element.textContent?.trim(),
    );

    expect(counts).toEqual(['12', '8', '4', '0']);
  });
});
