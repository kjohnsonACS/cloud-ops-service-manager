import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { PortalView } from '../../models/instance.model';

export type BannerTheme = 'light' | 'dark';

/**
 * Presentational banner component.
 *
 * The parent controls the active view and theme.
 * This component displays those values and emits user actions.
 */
@Component({
  selector: 'app-banner-bar',
  standalone: true,
  templateUrl: './banner-bar.component.html',
  styleUrl: './banner-bar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BannerBarComponent {
  readonly view = input.required<PortalView>();
  readonly theme = input.required<BannerTheme>();

  // [TODO: Keenan]: Replace with authenticated user/workspace data.
  readonly userName = input('Demo user');
  readonly userInitials = input('DU');
  readonly regionLabel = input('Multi-region demo');

  readonly themeToggle = output<void>();

  readonly currentPage = computed(() => {
    switch (this.view()) {
      case 'overview':
        return 'Overview';
      case 'instances':
        return 'Instances';
      case 'activity':
        return 'Activity';
    }
  });

  readonly themeToggleLabel = computed(() =>
    this.theme() === 'light' ? 'Switch to dark mode' : 'Switch to light mode',
  );
}
