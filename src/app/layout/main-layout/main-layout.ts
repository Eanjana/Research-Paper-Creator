import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [RouterOutlet, RouterLink],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MainLayout {
  readonly themeService = inject(ThemeService);

  readonly themeLabel = computed<string>(() =>
    this.themeService.theme() === 'light' ? 'Switch to dark theme' : 'Switch to light theme',
  );

  toggleTheme(): void {
    this.themeService.toggleTheme();
  }
}

