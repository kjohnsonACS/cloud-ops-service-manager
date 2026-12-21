import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

import { Ec2State } from '../../models/instance.model';
import { instanceStatusLabel } from '../../models/instance-presentation';

/**
 * The desktop table and details dialog use the standard size.
 * Mobile cards use the compact size from the original design.
 */
export type InstanceStatusBadgeSize = 'regular' | 'compact';

@Component({
  selector: 'app-instance-status-badge',
  standalone: true,
  templateUrl: './instance-status-badge.component.html',
  styleUrl: './instance-status-badge.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstanceStatusBadgeComponent {
  readonly state = input.required<Ec2State>();
  readonly size = input<InstanceStatusBadgeSize>('regular');

  readonly label = computed(() => instanceStatusLabel(this.state()));
}
