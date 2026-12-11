import { ChangeDetectionStrategy, Component, input } from '@angular/core';

import { StatCardComponent } from '../stat-card/stat-card.component';

/**
 * Composes the four overview metrics.
 *
 * App and InstanceStore own the underlying values.
 * This component only receives and displays them.
 */
@Component({
  selector: 'app-dashboard-summary',
  standalone: true,
  imports: [StatCardComponent],
  templateUrl: './dashboard-summary.component.html',
  styleUrl: './dashboard-summary.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DashboardSummaryComponent {
  readonly total = input.required<number>();

  readonly running = input.required<number>();

  readonly stopped = input.required<number>();

  readonly transitioning = input.required<number>();
}
