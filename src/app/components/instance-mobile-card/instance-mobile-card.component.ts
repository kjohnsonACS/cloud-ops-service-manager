import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { Ec2Instance } from '../../models/instance.model';

import { InstanceActionRequest } from '../../models/instance-directory.model';

import { primaryInstanceAction } from '../../models/instance-presentation';
import { InstanceStatusBadgeComponent } from '../instance-status-badge/instance-status-badge.component';
import { InstanceActionButtonComponent } from '../instance-action-button/instance-action-button.component';

@Component({
  selector: 'app-instance-mobile-card',
  standalone: true,
  imports: [InstanceStatusBadgeComponent, InstanceActionButtonComponent],
  templateUrl: './instance-mobile-card.component.html',
  styleUrl: './instance-mobile-card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstanceMobileCardComponent {
  readonly instance = input.required<Ec2Instance>();

  readonly busyKey = input<string | null>(null);

  readonly detailsRequested = output<Ec2Instance>();

  readonly actionRequested = output<InstanceActionRequest>();

  readonly primaryAction = primaryInstanceAction;

  requestDetails(): void {
    this.detailsRequested.emit(this.instance());
  }
}
