import { computed, inject, Injectable, signal } from '@angular/core';
import { ActivityEvent, Ec2Instance, InstanceAction } from '../models/instance.model';
import { InstanceRepository } from './instance.repository';

@Injectable({ providedIn: 'root' })
export class InstanceStore {
  private readonly repository = inject(InstanceRepository);
  private generation = 0;
  readonly instances = signal<ReadonlyArray<Ec2Instance>>([]);
  readonly activity = signal<ReadonlyArray<ActivityEvent>>([]);
  readonly loading = signal(true);
  readonly busyKey = signal<string | null>(null);
  readonly error = signal<string | null>(null);
  readonly total = computed(() => this.instances().length);
  readonly running = computed(() => this.instances().filter((i) => i.state === 'running').length);
  readonly stopped = computed(() => this.instances().filter((i) => i.state === 'stopped').length);
  readonly transitioning = computed(
    () => this.instances().filter((i) => i.state === 'pending' || i.state === 'stopping').length,
  );

  /** Remove user-specific data from memory when the session ends. */
  reset(): void {
    this.generation += 1;
    this.instances.set([]);
    this.activity.set([]);
    this.loading.set(true);
    this.error.set(null);
    this.busyKey.set(null);
  }

  async load(showSpinner = true): Promise<void> {
    const generation = this.generation;
    if (showSpinner) this.loading.set(true);
    this.error.set(null);
    try {
      const data = await this.repository.getDashboardData();
      if (generation !== this.generation) return;
      this.instances.set(data.instances);
      this.activity.set(data.activityEvents);
    } catch (error: unknown) {
      if (generation !== this.generation) return;
      this.error.set(error instanceof Error ? error.message : 'Unable to load dashboard.');
    } finally {
      if (generation === this.generation) this.loading.set(false);
    }
  }

  async performAction(instance: Ec2Instance, action: InstanceAction): Promise<boolean> {
    if (this.busyKey() !== null) return false;
    const generation = this.generation;
    this.error.set(null);
    this.busyKey.set(instance.key);
    const before = this.instances();
    // Optimistic transitions are only UI feedback; the repository determines final state.
    this.instances.update((list) =>
      list.map((item) =>
        item.key !== instance.key
          ? item
          : {
              ...item,
              state: action === 'start' ? 'pending' : action === 'stop' ? 'stopping' : item.state,
              health: action === 'reboot' ? 'checking' : item.health,
            },
      ),
    );
    try {
      await this.repository.performAction(instance.key, action);
      if (generation !== this.generation) return false;
      await this.load(false);
      if (generation !== this.generation) return false;
      return this.error() === null;
    } catch (error: unknown) {
      if (generation !== this.generation) return false;
      this.instances.set(before);
      this.error.set(error instanceof Error ? error.message : 'Unable to perform the action.');
      return false;
    } finally {
      if (generation === this.generation) this.busyKey.set(null);
    }
  }
}
