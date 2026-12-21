import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { PortalView } from '../../models/instance.model';

export type BannerTheme = 'light' | 'dark';

/**
 * Presentational top-of-workspace banner.
 * The parent owns navigation/theme state; this component only displays it
 * and emits user intent. No AWS calls or authentication logic belong here.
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

  // DEMO ONLY: replace these values with trusted user / workspace data later.
  readonly userName = input('Demo user');
  readonly userInitials = input('DU');
  readonly regionLabel = input('Multi-region demo');

  readonly themeToggle = output<void>();
  readonly signOutRequested = output<void>();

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
