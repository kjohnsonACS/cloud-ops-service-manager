import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';

import { Ec2State } from '../../models/instance.model';
import { InstanceStatusBadgeComponent } from './instance-status-badge.component';

describe('InstanceStatusBadgeComponent', () => {
  async function create(state: Ec2State = 'running') {
    await TestBed.configureTestingModule({
      imports: [InstanceStatusBadgeComponent],
    }).compileComponents();

    const fixture = TestBed.createComponent(InstanceStatusBadgeComponent);
    fixture.componentRef.setInput('state', state);
    await fixture.whenStable();
    return fixture;
  }

  it.each([
    ['running', 'Running', 'is-running'],
    ['stopped', 'Stopped', 'is-stopped'],
    ['pending', 'Starting', 'is-transition'],
    ['stopping', 'Stopping', 'is-transition'],
  ] as const)('renders %s as %s with the correct visual class', async (state, label, className) => {
    const fixture = await create(state);
    const root = fixture.nativeElement as HTMLElement;
    const badge = root.querySelector<HTMLElement>('.state-pill');

    expect(badge?.textContent?.trim()).toBe(label);
    expect(badge?.classList.contains(className)).toBe(true);
    expect(badge?.querySelector('.status-dot')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('uses the regular size by default and supports compact sizing', async () => {
    const fixture = await create();
    const badge = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.state-pill')!;

    expect(badge.classList.contains('is-compact')).toBe(false);

    fixture.componentRef.setInput('size', 'compact');
    await fixture.whenStable();

    expect(badge.classList.contains('is-compact')).toBe(true);
  });

  it('updates label and styling when the state input changes', async () => {
    const fixture = await create('running');
    const badge = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('.state-pill')!;

    fixture.componentRef.setInput('state', 'stopping');
    await fixture.whenStable();

    expect(badge.textContent?.trim()).toBe('Stopping');
    expect(badge.classList.contains('is-transition')).toBe(true);
    expect(badge.classList.contains('is-running')).toBe(false);
  });
});
