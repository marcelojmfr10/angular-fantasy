import { Component, inject } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { RouterLink, RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import {
  mdiCheck,
  mdiThemeLightDark,
  mdiTranslate,
  mdiWeatherNight,
  mdiWeatherSunny,
} from '@mdi/js';
import { LANGUAGES, LanguageStore } from '../core/i18n/language-store';
import { THEME_MODES, ThemeMode, ThemeStore } from '../core/theme/theme-store';
import { Icon } from '../shared/icon';

const THEME_ICONS: Record<ThemeMode, string> = {
  system: mdiThemeLightDark,
  light: mdiWeatherSunny,
  dark: mdiWeatherNight,
};

@Component({
  selector: 'app-shell',
  imports: [
    Icon,
    MatIconButton,
    MatMenu,
    MatMenuItem,
    MatMenuTrigger,
    RouterLink,
    RouterOutlet,
    TranslocoDirective,
  ],
  templateUrl: './shell.html',
  styleUrl: './shell.scss',
})
export class Shell {
  protected readonly theme = inject(ThemeStore);
  protected readonly language = inject(LanguageStore);
  protected readonly themes = THEME_MODES;
  protected readonly themeIcons = THEME_ICONS;
  protected readonly languages = LANGUAGES;
  protected readonly mdiTranslate = mdiTranslate;
  protected readonly mdiCheck = mdiCheck;
}
