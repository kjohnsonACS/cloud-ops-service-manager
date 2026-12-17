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

  // [TODO: Keenan]
  // Replace these inputs with authenticated user data later.
  // They do NOT enforce AWS permissions.
  readonly userName = input('Demo user');
  readonly userInitials = input('DU');
  readonly accessLabel = input('Illustrative access');

  readonly viewSelected = output<PortalView>();

  selectView(view: PortalView): void {
    this.viewSelected.emit(view);
  }
}
