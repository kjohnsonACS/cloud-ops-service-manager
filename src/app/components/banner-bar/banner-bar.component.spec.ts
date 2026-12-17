import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import { BannerBarComponent } from './banner-bar.component';

describe('BannerBarComponent', () => {
  async function create(
    view: 'overview' | 'instances' | 'activity' = 'overview',
    theme: 'light' | 'dark' = 'light',
  ) {
    TestBed.configureTestingModule({
      imports: [BannerBarComponent],
    });

    const fixture = TestBed.createComponent(BannerBarComponent);

    fixture.componentRef.setInput('view', view);
    fixture.componentRef.setInput('theme', theme);

    await fixture.whenStable();

    return fixture;
  }

  it('displays the current page', async () => {
    const fixture = await create('instances');

    const breadcrumb = fixture.nativeElement.querySelector('[aria-current="page"]') as HTMLElement;

    expect(breadcrumb.textContent?.trim()).toBe('Instances');
  });

  it('emits an event when the theme button is clicked', async () => {
    const fixture = await create();
    const onThemeToggle = vi.fn();

    fixture.componentInstance.themeToggle.subscribe(onThemeToggle);

    const button = fixture.nativeElement.querySelector('.theme-toggle') as HTMLButtonElement;

    expect(button.getAttribute('aria-label')).toBe('Switch to dark mode');

    button.click();

    expect(onThemeToggle).toHaveBeenCalledOnce();
  });

  it('provides an accessible light-mode label', async () => {
    const fixture = await create('overview', 'dark');

    const button = fixture.nativeElement.querySelector('.theme-toggle') as HTMLButtonElement;

    expect(button.getAttribute('aria-label')).toBe('Switch to light mode');
  });
});
