import { InstanceStatusBadgeComponent } from '../instance-status-badge/instance-status-badge.component';
import { InstanceActionButtonComponent } from '../instance-action-button/instance-action-button.component';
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
import { Ec2Instance } from '../../models/instance.model';
import { InstanceActionRequest } from '../../models/instance-directory.model';
import { primaryInstanceAction } from '../../models/instance-presentation';

@Component({
  selector: 'app-instance-details-dialog',
  standalone: true,
  imports: [DatePipe, InstanceStatusBadgeComponent, InstanceActionButtonComponent],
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

  readonly primaryAction = primaryInstanceAction;

  /** Called by App following a user's View details action. */
  open(instance: Ec2Instance): void {
    const dialog = this.dialog().nativeElement;
    if (dialog.open || !this.instances().some((item) => item.key === instance.key)) return;

    this.returnFocusTo =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.selectedKey.set(instance.key);

    // Render the heading and controls before showModal() selects initial focus.
    this.changeDetector.detectChanges();
    dialog.showModal();
  }

  close(): void {
    const dialog = this.dialog().nativeElement;
    if (dialog.open) dialog.close();
  }

  /** Handles Close button, native Escape, and other native dialog closures. */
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
}
