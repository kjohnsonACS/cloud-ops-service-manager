import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Ec2Instance, InstanceAction, PortalView } from './models/instance.model';
import { InstanceActionRequest } from './models/instance-directory.model';
import { BannerBarComponent } from './components/banner-bar/banner-bar.component';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { DashboardSummaryComponent } from './components/dashboard-summary/dashboard-summary.component';
import { InstanceDirectoryComponent } from './components/instance-directory/instance-directory.component';
import { ActivityFeedComponent } from './components/activity-feed/activity-feed.component';
import { InstanceDetailsDialogComponent } from './components/instance-details-dialog/instance-details-dialog.component';
import { ConfirmActionDialogComponent } from './components/confirm-action-dialog/confirm-action-dialog.component';
import { PageHeadingComponent } from './components/page-heading/page-heading.component';
import { AuthGatewayComponent } from './components/auth-gateway/auth-gateway.component';
import {
  DEFAULT_INSTANCE_DIRECTORY_FILTERS,
  InstanceDirectoryFilters,
} from './models/instance-directory.model';
import { canPerformInstanceAction, instanceActionLabel } from './models/instance-presentation';
import { InstanceStore } from './services/instance.store';
import { AuthService } from './auth/auth.service';

type Theme = 'light' | 'dark';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    BannerBarComponent,
    SidebarComponent,
    DashboardSummaryComponent,
    InstanceDirectoryComponent,
    ActivityFeedComponent,
    InstanceDetailsDialogComponent,
    ConfirmActionDialogComponent,
    PageHeadingComponent,
    AuthGatewayComponent,
  ],
  templateUrl: './app.html',
  styleUrls: ['./app.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  readonly store = inject(InstanceStore);
  readonly auth = inject(AuthService);
  readonly theme = signal<Theme>(this.initialTheme());
  readonly view = signal<PortalView>('overview');
  // Persist directory filters when switching between Overview, Instances and Activity.
  readonly directoryFilters = signal<InstanceDirectoryFilters>({
    ...DEFAULT_INSTANCE_DIRECTORY_FILTERS,
  });
  readonly announcement = signal('');

  readonly detailsDialog = viewChild.required(InstanceDetailsDialogComponent);
  readonly confirmDialog = viewChild.required(ConfirmActionDialogComponent);

  constructor() {
    effect(() => {
      const theme = this.theme();
      document.documentElement.dataset['theme'] = theme;
      localStorage.setItem('ec2-demo-theme', theme);
    });
    // Clear user-specific dashboard data whenever authentication is lost.
    effect(() => {
      if (!this.auth.isAuthenticated()) this.store.reset();
    });
    void this.initializeSession();
  }

  async initializeSession(): Promise<void> {
    await this.auth.initialize();
    if (this.auth.isAuthenticated()) await this.store.load();
  }

  async login(): Promise<void> {
    await this.auth.signIn();
    if (this.auth.isAuthenticated()) {
      await this.store.load();
      // The login button is removed from the DOM; move focus to the workspace.
      requestAnimationFrame(() => document.getElementById('main-content')?.focus());
    }
  }

  async logout(): Promise<void> {
    const success = await this.auth.signOut();
    if (!success) {
      this.announcement.set('Sign out failed. Your session may still be active.');
      return;
    }
    this.store.reset();
    this.announcement.set('');
    this.view.set('overview');
    this.directoryFilters.set({ ...DEFAULT_INSTANCE_DIRECTORY_FILTERS });
    // Restore a meaningful keyboard focus target after the dashboard disappears.
    requestAnimationFrame(() => document.getElementById('auth-main')?.focus());
  }

  private initialTheme(): Theme {
    const saved = localStorage.getItem('ec2-demo-theme');
    if (saved === 'light' || saved === 'dark') return saved;
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }

  toggleTheme(): void {
    this.theme.update((t) => (t === 'light' ? 'dark' : 'light'));
  }

  setView(view: PortalView): void {
    this.view.set(view);
    // The main landmark is focusable so screen reader and keyboard users
    // can orient themselves after a view transition.
    requestAnimationFrame(() => document.getElementById('main-content')?.focus());
  }

  actionLabel(action: InstanceAction): string {
    return instanceActionLabel(action);
  }

  canPerform(instance: Ec2Instance, action: InstanceAction): boolean {
    return canPerformInstanceAction(instance, action, this.store.busyKey() !== null);
  }

  openDetails(instance: Ec2Instance): void {
    this.detailsDialog().open(instance);
  }

  openAction(instance: Ec2Instance, action: InstanceAction): void {
    this.confirmDialog().open(instance, action);
  }

  /**
   * The dialog owns selection, close, and focus restoration. App owns the
   * operation and re-checks current instance permissions before execution.
   */
  async confirmAction(request: InstanceActionRequest): Promise<void> {
    const instance = this.store.instances().find((item) => item.key === request.instance.key);
    if (!instance || !this.canPerform(instance, request.action)) return;

    this.announcement.set(
      `${this.actionLabel(request.action)} requested for ${instance.name}. Demo operation in progress.`,
    );

    const success = await this.store.performAction(instance, request.action);

    this.announcement.set(
      success
        ? `${this.actionLabel(request.action)} completed for ${instance.name} in demo mode. No AWS resources were changed.`
        : `Demo operation failed for ${instance.name}. ${this.store.error() ?? ''}`,
    );
  }

  async refresh(): Promise<void> {
    await this.store.load();
    this.announcement.set(
      this.store.error() ? 'Unable to refresh demo instances.' : 'Demo instance list refreshed.',
    );
  }
}
