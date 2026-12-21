import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { AuthGatewayComponent } from './auth-gateway.component';

describe('AuthGatewayComponent', () => {
  async function create(mode: 'demo' | 'live' = 'demo') {
    TestBed.configureTestingModule({ imports: [AuthGatewayComponent] });
    const fixture = TestBed.createComponent(AuthGatewayComponent);
    fixture.componentRef.setInput('mode', mode);
    fixture.componentRef.setInput('theme', 'light');
    fixture.detectChanges();
    await fixture.whenStable();
    return fixture;
  }

  it('has a landmark, heading, and accessible Login control', async () => {
    const fixture = await create();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('main#auth-main')).not.toBeNull();
    expect(root.querySelector('h1')?.textContent).toContain('Your infrastructure.');
    expect(root.querySelector<HTMLButtonElement>('.login-button')?.textContent).toContain(
      'Login to demo',
    );
    expect(root.querySelectorAll('input[type=password]')).toHaveLength(0);
  });

  it('emits Login only when the action is enabled', async () => {
    const fixture = await create();
    const onLogin = vi.fn();
    fixture.componentInstance.loginRequested.subscribe(onLogin);
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '.login-button',
    )!;
    button.click();
    expect(onLogin).toHaveBeenCalledOnce();
    fixture.componentRef.setInput('busy', true);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(button.disabled).toBe(true);
    fixture.componentInstance.login();
    expect(onLogin).toHaveBeenCalledOnce();
  });

  it('provides SSO copy and a retry button on live session failure', async () => {
    const fixture = await create('live');
    const retry = vi.fn();
    fixture.componentInstance.retryRequested.subscribe(retry);
    fixture.componentRef.setInput('error', 'Session unavailable');
    fixture.detectChanges();
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(root.querySelector('.login-button')?.textContent).toContain('Login with single sign-on');
    expect(root.querySelector('[role=alert]')?.textContent).toContain('Session unavailable');
    root.querySelector<HTMLButtonElement>('.retry-link')!.click();
    expect(retry).toHaveBeenCalledOnce();
  });

  it('offers a keyboard-operable theme switch', async () => {
    const fixture = await create();
    const toggle = vi.fn();
    fixture.componentInstance.themeToggle.subscribe(toggle);
    const button = (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>(
      '.theme-switch',
    )!;
    expect(button.getAttribute('aria-label')).toBe('Switch to dark mode');
    button.click();
    expect(toggle).toHaveBeenCalledOnce();
  });
});
