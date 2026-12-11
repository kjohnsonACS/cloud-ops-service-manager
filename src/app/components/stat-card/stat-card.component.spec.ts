import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import {
  StatCardComponent,
  StatCardVariant,
} from './stat-card.component';

describe('StatCardComponent', () => {
  async function create(
    variant: StatCardVariant = 'running',
    value = 7,
  ) {
    await TestBed.configureTestingModule({
      imports: [StatCardComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(StatCardComponent);

    fixture.componentRef.setInput('label', 'Running');
    fixture.componentRef.setInput('value', value);
    fixture.componentRef.setInput(
      'description',
      'Instances powered on',
    );
    fixture.componentRef.setInput('variant', variant);

    await fixture.whenStable();

    return fixture;
  }

  it('renders a label, numeric value, and description', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.stat-top')?.textContent)
      .toContain('Running');

    expect(root.querySelector('.stat-number')?.textContent?.trim())
      .toBe('7');

    expect(root.querySelector('.stat-foot')?.textContent)
      .toContain('Instances powered on');
  });

  it('responds to an updated count', async () => {
    const fixture = await create('running', 7);

    fixture.componentRef.setInput('value', 8);

    await fixture.whenStable();

    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.stat-number')?.textContent?.trim())
      .toBe('8');
  });

  it('renders a decorative status dot for state cards only', async () => {
    const fixture = await create('running');

    const root = fixture.nativeElement as HTMLElement;

    expect(root.querySelector('.tiny-dot')).not.toBeNull();

    fixture.componentRef.setInput('variant', 'all');

    await fixture.whenStable();

    expect(root.querySelector('.tiny-dot')).toBeNull();
  });
});
 