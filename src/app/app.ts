import { DatePipe } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { Ec2Instance, InstanceAction, PortalView } from './models/instance.model';
import { BannerBarComponent } from './components/banner-bar/banner-bar.component';
import { SidebarComponent } from './components/sidebar/sidebar.component';
import { DashboardSummaryComponent } from './components/dashboard-summary/dashboard-summary.component';
import { InstanceDirectoryComponent } from './components/instance-directory/instance-directory.component';
import {
  DEFAULT_INSTANCE_DIRECTORY_FILTERS,
  InstanceDirectoryFilters,
} from './models/instance-directory.model';
import {
  canPerformInstanceAction,
  instanceActionLabel,
  instanceStatusLabel,
  primaryInstanceAction,
} from './models/instance-presentation';
import { InstanceStore } from './services/instance.store';
import { ActivityFeedComponent } from './components/activity-feed/activity-feed.component';
import { InstanceDetailsDialogComponent } from './components/instance-details-dialog/instance-details-dialog.component';

type Theme = 'light' | 'dark';
interface ActionRequest {
  readonly instanceKey: string;
  readonly action: InstanceAction;
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [
    DatePipe,
    ActivityFeedComponent,
    BannerBarComponent,
    SidebarComponent,
    DashboardSummaryComponent,
    InstanceDetailsDialogComponent,
    InstanceDirectoryComponent,
  ],
  templateUrl: './app.html',
  styleUrls: ['./app.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  readonly store = inject(InstanceStore);
  readonly theme = signal<Theme>(this.initialTheme());
  readonly view = signal<PortalView>('overview');
  // Persist directory filters when switching between Overview, Instances and Activity.
  readonly directoryFilters = signal<InstanceDirectoryFilters>({
    ...DEFAULT_INSTANCE_DIRECTORY_FILTERS,
  });
  readonly announcement = signal('');
  readonly detailsKey = signal<string | null>(null);
  readonly actionRequest = signal<ActionRequest | null>(null);

  readonly detailsDialog = viewChild.required<ElementRef<HTMLDialogElement>>('detailsDialog');
  readonly confirmDialog = viewChild.required<ElementRef<HTMLDialogElement>>('confirmDialog');
  private detailsTrigger: HTMLElement | null = null;
  private actionTrigger: HTMLElement | null = null;

  readonly selectedInstance = computed(
    () => this.store.instances().find((i) => i.key === this.detailsKey()) ?? null,
  );
  readonly requestedInstance = computed(
    () => this.store.instances().find((i) => i.key === this.actionRequest()?.instanceKey) ?? null,
  );

  constructor() {
    effect(() => {
      const theme = this.theme();
      document.documentElement.dataset['theme'] = theme;
      localStorage.setItem('ec2-demo-theme', theme);
    });
    void this.store.load();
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

  statusLabel(state: Ec2Instance['state']): string {
    return instanceStatusLabel(state);
  }

  actionLabel(action: InstanceAction): string {
    return instanceActionLabel(action);
  }

  primaryAction(instance: Ec2Instance): InstanceAction | null {
    return primaryInstanceAction(instance);
  }

  canPerform(instance: Ec2Instance, action: InstanceAction): boolean {
    return canPerformInstanceAction(instance, action, this.store.busyKey() !== null);
  }

  openDetails(instance: Ec2Instance): void {
    this.detailsTrigger =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.detailsKey.set(instance.key);
    this.detailsDialog().nativeElement.showModal();
  }

  closeDetails(): void {
    this.detailsDialog().nativeElement.close();
  }
  onDetailsClosed(): void {
    this.detailsKey.set(null);
    this.restoreFocus(this.detailsTrigger);
    this.detailsTrigger = null;
  }

  openAction(instance: Ec2Instance, action: InstanceAction): void {
    if (!this.canPerform(instance, action)) return;
    // A native confirmation dialog is placed above the details dialog when
    // launched from it; closing returns focus to the originating action.
    this.actionTrigger =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    this.actionRequest.set({ instanceKey: instance.key, action });
    this.confirmDialog().nativeElement.showModal();
  }

  closeConfirm(): void {
    this.confirmDialog().nativeElement.close();
  }
  onConfirmClosed(): void {
    this.actionRequest.set(null);
    this.restoreFocus(this.actionTrigger);
    this.actionTrigger = null;
  }

  private restoreFocus(target: HTMLElement | null): void {
    if (target?.isConnected) target.focus();
    else document.getElementById('main-content')?.focus();
  }

  async confirmAction(): Promise<void> {
    const request = this.actionRequest();
    const instance = this.requestedInstance();
    if (!request || !instance || !this.canPerform(instance, request.action)) return;
    this.closeConfirm();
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
