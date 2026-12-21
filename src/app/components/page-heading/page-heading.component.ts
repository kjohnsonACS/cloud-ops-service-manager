import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { PortalView } from '../../models/instance.model';

interface HeadingContent {
  readonly title: string;
  readonly description: string;
}

/**
 * All page-specific copy lives with the page heading.
 * Adding a PortalView requires a corresponding entry here.
 */
const PAGE_HEADINGS: Record<PortalView, HeadingContent> = {
  overview: {
    title: 'Infrastructure overview',
    description: 'Manage, monitor, and take action on the resources you can access.',
  },
  instances: {
    title: 'Your instances',
    description: 'Find and manage your accessible EC2 resources.',
  },
  activity: {
    title: 'Activity log',
    description: 'A timeline of recent instance operations across your accessible resources.',
  },
};

@Component({
  selector: 'app-page-heading',
  standalone: true,
  templateUrl: './page-heading.component.html',
  styleUrl: './page-heading.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageHeadingComponent {
  readonly view = input.required<PortalView>();

  readonly loading = input(false);
  readonly busy = input(false);

  readonly refreshRequested = output<void>();

  readonly content = computed(() => PAGE_HEADINGS[this.view()]);

  readonly refreshDisabled = computed(() => this.loading() || this.busy());

  requestRefresh(): void {
    if (!this.refreshDisabled()) {
      this.refreshRequested.emit();
    }
  }
}
