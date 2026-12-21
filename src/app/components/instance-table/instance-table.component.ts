import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';

import { Ec2Instance, InstanceAction } from '../../models/instance.model';

import { InstanceActionRequest } from '../../models/instance-directory.model';

import { InstanceStatusBadgeComponent } from '../instance-status-badge/instance-status-badge.component';

import {
  canPerformInstanceAction,
  instanceActionLabel,
  instanceStatusLabel,
  primaryInstanceAction,
} from '../../models/instance-presentation';

@Component({
  selector: 'app-instance-table',
  standalone: true,
  imports: [InstanceStatusBadgeComponent],
  templateUrl: './instance-table.component.html',
  styleUrl: './instance-table.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstanceTableComponent {
  readonly instances = input.required<ReadonlyArray<Ec2Instance>>();

  readonly busyKey = input<string | null>(null);

  readonly detailsRequested = output<Ec2Instance>();

  readonly actionRequested = output<InstanceActionRequest>();

  readonly actionLabel = instanceActionLabel;
  readonly primaryAction = primaryInstanceAction;

  canPerform(instance: Ec2Instance, action: InstanceAction): boolean {
    return canPerformInstanceAction(instance, action, this.busyKey() !== null);
  }

  requestAction(instance: Ec2Instance, action: InstanceAction): void {
    if (this.canPerform(instance, action)) {
      this.actionRequested.emit({
        instance,
        action,
      });
    }
  }
}
