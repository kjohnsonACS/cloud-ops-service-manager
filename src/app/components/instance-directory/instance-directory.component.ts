import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { Ec2Instance, InstanceAction, PortalView } from '../../models/instance.model';
import {
  DEFAULT_INSTANCE_DIRECTORY_FILTERS,
  DirectorySort,
  DirectoryStateFilter,
  InstanceActionRequest,
  InstanceDirectoryFilters,
} from '../../models/instance-directory.model';
import {
  canPerformInstanceAction,
  instanceActionLabel,
  instanceStatusLabel,
  primaryInstanceAction,
} from '../../models/instance-presentation';

@Component({
  selector: 'app-instance-directory',
  standalone: true,
  templateUrl: './instance-directory.component.html',
  styleUrl: './instance-directory.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstanceDirectoryComponent {
  readonly instances = input.required<ReadonlyArray<Ec2Instance>>();
  readonly view = input.required<PortalView>();
  readonly filters = input.required<InstanceDirectoryFilters>();
  readonly busyKey = input<string | null>(null);

  readonly filtersChange = output<InstanceDirectoryFilters>();
  readonly detailsRequested = output<Ec2Instance>();
  readonly actionRequested = output<InstanceActionRequest>();

  readonly accounts = computed(() =>
    [...new Set(this.instances().map((instance) => instance.accountName))].sort(),
  );

  readonly counts = computed(() => {
    const instances = this.instances();
    return {
      all: instances.length,
      running: instances.filter((instance) => instance.state === 'running').length,
      stopped: instances.filter((instance) => instance.state === 'stopped').length,
      transitioning: instances.filter(
        (instance) => instance.state === 'pending' || instance.state === 'stopping',
      ).length,
    };
  });

  readonly filteredInstances = computed(() => {
    const { search, account, state, sort } = this.filters();
    const query = search.trim().toLowerCase();

    return this.instances()
      .filter((instance) => account === 'all' || instance.accountName === account)
      .filter(
        (instance) =>
          state === 'all' ||
          (state === 'transitioning'
            ? instance.state === 'pending' || instance.state === 'stopping'
            : instance.state === state),
      )
      .filter(
        (instance) =>
          !query ||
          [
            instance.name,
            instance.instanceId,
            instance.accountName,
            instance.region,
            instance.owner,
          ].some((value) => value.toLowerCase().includes(query)),
      )
      .sort((a, b) => {
        if (sort === 'state') return a.state.localeCompare(b.state) || a.name.localeCompare(b.name);
        if (sort === 'account')
          return a.accountName.localeCompare(b.accountName) || a.name.localeCompare(b.name);
        return a.name.localeCompare(b.name);
      });
  });

  readonly statusLabel = instanceStatusLabel;
  readonly actionLabel = instanceActionLabel;
  readonly primaryAction = primaryInstanceAction;

  canPerform(instance: Ec2Instance, action: InstanceAction): boolean {
    return canPerformInstanceAction(instance, action, this.busyKey() !== null);
  }

  setSearch(event: Event): void {
    this.updateFilters({ search: (event.target as HTMLInputElement).value });
  }

  setAccount(event: Event): void {
    this.updateFilters({ account: (event.target as HTMLSelectElement).value });
  }

  setSort(event: Event): void {
    this.updateFilters({ sort: (event.target as HTMLSelectElement).value as DirectorySort });
  }

  setState(state: DirectoryStateFilter): void {
    this.updateFilters({ state });
  }

  resetFilters(): void {
    this.filtersChange.emit({ ...DEFAULT_INSTANCE_DIRECTORY_FILTERS });
  }

  private updateFilters(patch: Partial<InstanceDirectoryFilters>): void {
    this.filtersChange.emit({ ...this.filters(), ...patch });
  }

  requestAction(instance: Ec2Instance, action: InstanceAction): void {
    if (this.canPerform(instance, action)) {
      this.actionRequested.emit({ instance, action });
    }
  }
}
