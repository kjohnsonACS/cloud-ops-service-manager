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

  // DEMO ONLY: Replace these inputs with trusted authenticated user data later.
  // Displaying this label/identity does NOT enforce any AWS permission.
  readonly userName = input('Demo user');
  readonly userInitials = input('DU');
  readonly accessLabel = input('Illustrative access');
  readonly workspaceNote = input('Demonstration workspace');

  readonly viewSelected = output<PortalView>();

  selectView(view: PortalView): void {
    this.viewSelected.emit(view);
  }
}
