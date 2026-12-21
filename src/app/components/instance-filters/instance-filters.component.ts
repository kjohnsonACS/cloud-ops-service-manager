import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';

import type {
  DirectorySort,
  DirectoryStateFilter,
  InstanceDirectoryFilters,
} from '../../models/instance-directory.model';

/**
 * State counts before applying the user's filters.
 */
export interface InstanceFilterCounts {
  readonly all: number;
  readonly running: number;
  readonly stopped: number;
  readonly transitioning: number;
}

@Component({
  selector: 'app-instance-filters',
  standalone: true,
  templateUrl: './instance-filters.component.html',
  styleUrl: './instance-filters.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstanceFiltersComponent {
  readonly filters =
    input.required<InstanceDirectoryFilters>();

  readonly accounts =
    input.required<ReadonlyArray<string>>();

  readonly counts =
    input.required<InstanceFilterCounts>();

  readonly filtersChange =
    output<InstanceDirectoryFilters>();

  setSearch(event: Event): void {
    const search =
      (event.target as HTMLInputElement).value;

    this.updateFilters({ search });
  }

  setAccount(event: Event): void {
    const account =
      (event.target as HTMLSelectElement).value;

    this.updateFilters({ account });
  }

  setSort(event: Event): void {
    const sort =
      (event.target as HTMLSelectElement).value;

    this.updateFilters({ sort: sort as DirectorySort });
  }

  setState(state: DirectoryStateFilter): void {
    this.updateFilters({ state });
  }

  private updateFilters(
    patch: Partial<InstanceDirectoryFilters>,
  ): void {
    this.filtersChange.emit({
      ...this.filters(),
      ...patch,
    });
  }
}
 