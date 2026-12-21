import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

import { Ec2Instance, InstanceAction } from '../../models/instance.model';
import { InstanceActionRequest } from '../../models/instance-directory.model';
import { canPerformInstanceAction, instanceActionLabel } from '../../models/instance-presentation';

/** Selects the original appearance and visible label for each existing location. */
export type InstanceActionButtonVariant = 'table' | 'mobile' | 'details-primary' | 'details-reboot';

/**
 * A single guarded Start/Stop/Reboot control.
 *
 * The parent chooses which action to offer, passes the current instance,
 * and handles actionRequested (normally by opening confirmation).
 * This component never performs the operation or grants authorization.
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

  // Preserve the desktop/mobile resource-specific accessible names.
  readonly accessibleLabel = computed(() =>
    this.variant() === 'table' || this.variant() === 'mobile'
      ? `${this.label()} ${this.instance().name}`
      : null,
  );

  readonly canPerform = computed(() =>
    canPerformInstanceAction(this.instance(), this.action(), this.busy()),
  );

  requestAction(): void {
    // Guard the output in addition to disabling the native button.
    if (!this.canPerform()) return;
    this.actionRequested.emit({
      instance: this.instance(),
      action: this.action(),
    });
  }
}
