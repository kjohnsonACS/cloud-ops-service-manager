import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { PortalAuthMode } from '../../auth/auth.config';
import { BannerTheme } from '../banner-bar/banner-bar.component';

@Component({
  selector: 'app-auth-gateway',
  standalone: true,
  templateUrl: './auth-gateway.component.html',
  styleUrl: './auth-gateway.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AuthGatewayComponent {
  readonly mode = input.required<PortalAuthMode>();
  readonly theme = input.required<BannerTheme>();
  readonly busy = input(false);
  readonly error = input<string | null>(null);
  readonly loginRequested = output<void>();
  readonly themeToggle = output<void>();
  readonly retryRequested = output<void>();

  readonly themeToggleLabel = computed(() =>
    this.theme() === 'light' ? 'Switch to dark mode' : 'Switch to light mode',
  );
  readonly loginLabel = computed(() =>
    this.mode() === 'demo' ? 'Login to demo' : 'Login with single sign-on',
  );

  login(): void {
    if (!this.busy()) this.loginRequested.emit();
  }
}
