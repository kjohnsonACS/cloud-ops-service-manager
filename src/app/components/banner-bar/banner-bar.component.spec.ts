import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { BannerBarComponent } from './banner-bar.component';

describe('BannerBarComponent', () => {
  async function create(
    view: 'overview' | 'instances' | 'activity' = 'overview',
    theme: 'light' | 'dark' = 'light',
  ) {
    TestBed.configureTestingModule({ imports: [BannerBarComponent] });
    const fixture = TestBed.createComponent(BannerBarComponent);
    fixture.componentRef.setInput('view', view);
    fixture.componentRef.setInput('theme', theme);
    await fixture.whenStable();
    return fixture;
  }

  it('shows the current workspace view', async () => {
    const fixture = await create('instances');
    const breadcrumb = fixture.nativeElement.querySelector('[aria-current="page"]') as HTMLElement;
    expect(breadcrumb.textContent?.trim()).toBe('Instances');
  });

  it('emits themeToggle when the theme button is activated', async () => {
    const fixture = await create();
    const onThemeToggle = vi.fn();
    fixture.componentInstance.themeToggle.subscribe(onThemeToggle);
    const button = fixture.nativeElement.querySelector('.theme-toggle') as HTMLButtonElement;
    expect(button.getAttribute('aria-label')).toBe('Switch to dark mode');
    button.click();
    expect(onThemeToggle).toHaveBeenCalledOnce();
  });

  it('labels the light-mode action correctly when dark mode is active', async () => {
    const fixture = await create('overview', 'dark');
    const button = fixture.nativeElement.querySelector('.theme-toggle') as HTMLButtonElement;
    expect(button.getAttribute('aria-label')).toBe('Switch to light mode');
  });

  it('identifies the demo user without inventing a profile action', async () => {
    const fixture = await create();
    const avatar = fixture.nativeElement.querySelector('.header-avatar') as HTMLElement;
    expect(avatar.getAttribute('aria-label')).toBe('Signed in as Demo user');
    expect(avatar.textContent?.trim()).toBe('DU');
  });
  it('emits a sign-out request', async () => {
    const fixture = await create();
    const onSignOut = vi.fn();
    fixture.componentInstance.signOutRequested.subscribe(onSignOut);
    const button = fixture.nativeElement.querySelector('.signout-button') as HTMLButtonElement;
    expect(button.getAttribute('aria-label')).toBe('Sign out of the portal');
    button.click();
    expect(onSignOut).toHaveBeenCalledOnce();
  });
});
