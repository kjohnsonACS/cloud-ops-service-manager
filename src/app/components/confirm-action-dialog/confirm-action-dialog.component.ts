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

import { canPerformInstanceAction, instanceActionLabel } from '../../models/instance-presentation';

interface PendingConfirmation {
  readonly instanceKey: string;
  readonly action: InstanceAction;
}

@Component({
  selector: 'app-confirm-action-dialog',
  standalone: true,
  templateUrl: './confirm-action-dialog.component.html',
  styleUrl: './confirm-action-dialog.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmActionDialogComponent {
  private readonly changeDetector = inject(ChangeDetectorRef);

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('confirmDialog');

  private returnFocusTo: HTMLElement | null = null;

  private readonly selection = signal<PendingConfirmation | null>(null);

  readonly instances = input.required<ReadonlyArray<Ec2Instance>>();

  readonly busy = input(false);

  readonly confirmed = output<InstanceActionRequest>();

  readonly request = this.selection.asReadonly();

  readonly selectedInstance = computed(
    () => this.instances().find((instance) => instance.key === this.request()?.instanceKey) ?? null,
  );

  readonly canConfirm = computed(() => {
    const request = this.request();
    const instance = this.selectedInstance();

    return (
      !!request && !!instance && canPerformInstanceAction(instance, request.action, this.busy())
    );
  });

  readonly actionLabel = instanceActionLabel;

  open(instance: Ec2Instance, action: InstanceAction): void {
    const dialog = this.dialog().nativeElement;

    if (dialog.open) {
      return;
    }

    const current = this.instances().find((item) => item.key === instance.key);

    if (!current || !canPerformInstanceAction(current, action, this.busy())) {
      return;
    }

    this.returnFocusTo =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    this.selection.set({
      instanceKey: current.key,
      action,
    });

    // Render confirmation content before modal focus.
    this.changeDetector.detectChanges();

    dialog.showModal();
  }

  close(): void {
    const dialog = this.dialog().nativeElement;

    if (dialog.open) {
      dialog.close();
    }
  }

  /**
   * Handle all closure paths, including Escape.
   */
  onClosed(): void {
    this.selection.set(null);

    const trigger = this.returnFocusTo;
    this.returnFocusTo = null;

    if (trigger?.isConnected) {
      trigger.focus();
    } else {
      document.getElementById('main-content')?.focus();
    }
  }

  confirm(): void {
    const dialog = this.dialog().nativeElement;
    const request = this.request();
    const instance = this.selectedInstance();

    if (!dialog.open || !request || !instance || !this.canConfirm()) {
      return;
    }

    this.close();

    this.confirmed.emit({
      instance,
      action: request.action,
    });
  }
}
