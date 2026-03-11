import { DOCUMENT } from '@angular/common';
import { effect, inject, Injectable, signal } from '@angular/core';

/**
 * @description Theme state and persistence.
 * @author Anjana E
 * @date 11-03-2026
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);

  /**
   * @description Writable theme mode signal (light/dark).
   * @author Anjana E
   * @date 11-03-2026
   */
  readonly theme = signal<'light' | 'dark'>('light');

  constructor() {
    const stored = this.readStoredTheme();
    if (stored) {
      this.theme.set(stored);
    }

    effect(() => {
      const nextTheme = this.theme();
      this.applyThemeToDom(nextTheme);
      this.persistTheme(nextTheme);
    });
  }

  /**
   * @description Toggle theme between light and dark.
   * @author Anjana E
   * @date 11-03-2026
   */
  toggleTheme(): void {
    this.theme.update((t) => (t === 'light' ? 'dark' : 'light'));
  }

  /**
   * @description Set theme to a specific mode.
   * @author Anjana E
   * @date 11-03-2026
   */
  setTheme(theme: 'light' | 'dark'): void {
    this.theme.set(theme);
  }

  /**
   * @description Read stored theme from localStorage key `rp-theme`.
   * @author Anjana E
   * @date 11-03-2026
   */
  private readStoredTheme(): 'light' | 'dark' | null {
    try {
      const raw = localStorage.getItem('rp-theme');
      if (raw === 'light' || raw === 'dark') {
        return raw;
      }
      return null;
    } catch {
      return null;
    }
  }

  /**
   * @description Persist theme to localStorage key `rp-theme`.
   * @author Anjana E
   * @date 11-03-2026
   */
  private persistTheme(theme: 'light' | 'dark'): void {
    try {
      localStorage.setItem('rp-theme', theme);
    } catch {
      // ignore storage failures (private mode / blocked storage)
    }
  }

  /**
   * @description Apply theme to document root via `data-theme`.
   * @author Anjana E
   * @date 11-03-2026
   */
  private applyThemeToDom(theme: 'light' | 'dark'): void {
    this.document.documentElement.setAttribute('data-theme', theme);
  }
}

