import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  computed,
  inject,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { Ec2Instance, InstanceAction } from '../../models/instance.model';

import { InstanceActionRequest } from '../../models/instance-directory.model';

import { InstanceStatusBadgeComponent } from '../instance-status-badge/instance-status-badge.component';

import {
  canPerformInstanceAction,
  instanceActionLabel,
  primaryInstanceAction,
} from '../../models/instance-presentation';

@Component({
  selector: 'app-instance-details-dialog',
  standalone: true,
  imports: [DatePipe, InstanceStatusBadgeComponent],
  templateUrl: './instance-details-dialog.component.html',
  styleUrl: './instance-details-dialog.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InstanceDetailsDialogComponent {
  private readonly changeDetector = inject(ChangeDetectorRef);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('detailsDialog');

  private returnFocusTo: HTMLElement | null = null;

  readonly instances = input.required<ReadonlyArray<Ec2Instance>>();

  readonly busy = input(false);

  readonly actionRequested = output<InstanceActionRequest>();

  private readonly selectedKey = signal<string | null>(null);

  readonly selectedInstance = computed(
    () => this.instances().find((instance) => instance.key === this.selectedKey()) ?? null,
  );

  readonly actionLabel = instanceActionLabel;
  readonly primaryAction = primaryInstanceAction;

  /**
   * Open the details dialog for an authorized instance.
   */
  open(instance: Ec2Instance): void {
    const dialog = this.dialog().nativeElement;

    if (dialog.open || !this.instances().some((item) => item.key === instance.key)) {
      return;
    }

    this.returnFocusTo =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    this.selectedKey.set(instance.key);

    // Render dialog content before the browser sets focus.
    this.changeDetector.detectChanges();

    dialog.showModal();
  }

  close(): void {
    const dialog = this.dialog().nativeElement;

    if (dialog.open) {
      dialog.close();
    }
  }

  onClosed(): void {
    this.selectedKey.set(null);

    const target = this.returnFocusTo;
    this.returnFocusTo = null;

    if (target?.isConnected) {
      target.focus();
    } else {
      document.getElementById('main-content')?.focus();
    }
  }

  /**
   * UI availability check only.
   * Backend authorization remains mandatory.
   */
  canPerform(instance: Ec2Instance, action: InstanceAction): boolean {
    return canPerformInstanceAction(instance, action, this.busy());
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
