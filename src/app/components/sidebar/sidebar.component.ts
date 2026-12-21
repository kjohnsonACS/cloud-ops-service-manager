import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { PortalView } from '../../models/instance.model';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  templateUrl: './sidebar.component.html',
  styleUrl: './sidebar.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SidebarComponent {
  readonly view = input.required<PortalView>();
  readonly instanceCount = input.required<number>();

  readonly userName = input<string>();
  readonly userInitials = input<string>();
  readonly accessLabel = input<string>();

  readonly viewSelected = output<PortalView>();

  selectView(view: PortalView): void {
    this.viewSelected.emit(view);
  }
}
