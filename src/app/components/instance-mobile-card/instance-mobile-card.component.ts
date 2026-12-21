import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { Ec2Instance, InstanceAction } from '../../models/instance.model';

import { InstanceActionRequest } from '../../models/instance-directory.model';

import {
  canPerformInstanceAction,
  instanceActionLabel,
  primaryInstanceAction,
} from '../../models/instance-presentation';
import { InstanceStatusBadgeComponent } from '../instance-status-badge/instance-status-badge.component';

@Component({
  selector: 'app-instance-mobile-card',
  standalone: true,
  imports: [InstanceStatusBadgeComponent],
  templateUrl: './instance-mobile-card.component.html',
  styleUrl: './instance-mobile-card.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstanceMobileCardComponent {
  readonly instance = input.required<Ec2Instance>();

  readonly busyKey = input<string | null>(null);

  readonly detailsRequested = output<Ec2Instance>();

  readonly actionRequested = output<InstanceActionRequest>();

  readonly actionLabel = instanceActionLabel;
  readonly primaryAction = primaryInstanceAction;

  canPerform(action: InstanceAction): boolean {
    return canPerformInstanceAction(this.instance(), action, this.busyKey() !== null);
  }

  requestDetails(): void {
    this.detailsRequested.emit(this.instance());
  }

  requestAction(action: InstanceAction): void {
    if (!this.canPerform(action)) {
      return;
    }

    this.actionRequested.emit({
      instance: this.instance(),
      action,
    });
  }
}
