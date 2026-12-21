import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { DashboardData } from '../models/instance.model';
import { InstanceRepository } from './instance.repository';
import { InstanceStore } from './instance.store';

describe('InstanceStore authentication boundaries', () => {
  it('discards an in-flight dashboard response after sign-out reset', async () => {
    let resolveDashboard!: (data: DashboardData) => void;
    const pending = new Promise<DashboardData>((resolve) => {
      resolveDashboard = resolve;
    });
    const repository: InstanceRepository = {
      getDashboardData: () => pending,
      performAction: async () => undefined,
    };
    TestBed.configureTestingModule({
      providers: [InstanceStore, { provide: InstanceRepository, useValue: repository }],
    });
    const store = TestBed.inject(InstanceStore);
    const loading = store.load();
    store.reset();
    resolveDashboard({ instances: [], activityEvents: [] });
    await loading;
    expect(store.instances()).toEqual([]);
    expect(store.activity()).toEqual([]);
    expect(store.loading()).toBe(true);
  });
});
