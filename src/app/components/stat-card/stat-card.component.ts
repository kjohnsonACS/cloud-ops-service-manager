import {
  ChangeDetectionStrategy,
  Component,
  input,
} from '@angular/core';

/**
 * Visual treatment for a summary metric.
 * This is not an EC2 state or authorization rule.
 */
export type StatCardVariant =
  | 'all'
  | 'running'
  | 'stopped'
  | 'transitioning';

@Component({
  selector: 'app-stat-card',
  standalone: true,
  templateUrl: './stat-card.component.html',
  styleUrl: './stat-card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatCardComponent {
  readonly label = input.required<string>();

  readonly value = input.required<number>();

  readonly description = input.required<string>();

  readonly variant = input.required<StatCardVariant>();
}
 