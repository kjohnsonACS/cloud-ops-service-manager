import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { Ec2Instance, InstanceAction } from '../../models/instance.model';

import { InstanceActionRequest } from '../../models/instance-directory.model';

import { canPerformInstanceAction, instanceActionLabel } from '../../models/instance-presentation';

/**
 * Selects the appearance and label for
 * each existing button location.
 */
export type InstanceActionButtonVariant = 'table' | 'mobile' | 'details-primary' | 'details-reboot';

/**
 * Reusable Start / Stop / Reboot button.
 *
 * Parent components decide which actions to offer.
 * This component validates availability and emits
 * the requested action.
 */
@Component({
  selector: 'app-instance-action-button',
  standalone: true,
  templateUrl: './instance-action-button.component.html',
  styleUrl: './instance-action-button.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.data-variant]': 'variant()',
  },
})
export class InstanceActionButtonComponent {
  readonly instance = input.required<Ec2Instance>();

  readonly action = input.required<InstanceAction>();

  readonly busy = input(false);

  readonly variant = input<InstanceActionButtonVariant>('table');

  readonly actionRequested = output<InstanceActionRequest>();

  readonly label = computed(() => instanceActionLabel(this.action()));

  readonly buttonText = computed(() =>
    this.variant() === 'details-primary' ? `${this.label()} instance` : this.label(),
  );

  readonly accessibleLabel = computed(() =>
    this.variant() === 'table' || this.variant() === 'mobile'
      ? `${this.label()} ${this.instance().name}`
      : null,
  );

  readonly canPerform = computed(() =>
    canPerformInstanceAction(this.instance(), this.action(), this.busy()),
  );

  requestAction(): void {
    if (!this.canPerform()) {
      return;
    }

    this.actionRequested.emit({
      instance: this.instance(),
      action: this.action(),
    });
  }
}
