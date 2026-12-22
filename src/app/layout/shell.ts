import { Component, inject } from '@angular/core';
import { MatButton, MatIconButton } from '@angular/material/button';
import { MatMenu, MatMenuItem, MatMenuTrigger } from '@angular/material/menu';
import { Router, RouterLink, RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import {
  mdiAccount,
  mdiCheck,
  mdiCog,
  mdiLogout,
  mdiThemeLightDark,
  mdiTranslate,
  mdiWeatherNight,
  mdiWeatherSunny,
} from '@mdi/js';
import { AuthStore } from '../core/auth/auth-store';
import { LANGUAGES, LanguageStore } from '../core/i18n/language-store';
import { Realtime } from '../core/realtime/realtime';
import { THEME_MODES, ThemeMode, ThemeStore } from '../core/theme/theme-store';
import { Avatar } from '../shared/avatar';
import { Icon } from '../shared/icon';

const THEME_ICONS: Record<ThemeMode, string> = {
  system: mdiThemeLightDark,
  light: mdiWeatherSunny,
  dark: mdiWeatherNight,
};

@Component({
  selector: 'app-shell',
  imports: [
    Avatar,
    Icon,
    MatButton,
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
  private readonly router = inject(Router);
  protected readonly auth = inject(AuthStore);
  protected readonly theme = inject(ThemeStore);
  protected readonly language = inject(LanguageStore);
  protected readonly offline = inject(Realtime).offline;
  protected readonly themes = THEME_MODES;
  protected readonly themeIcons = THEME_ICONS;
  protected readonly languages = LANGUAGES;
  protected readonly mdiTranslate = mdiTranslate;
  protected readonly mdiCheck = mdiCheck;
  protected readonly mdiCog = mdiCog;
  protected readonly mdiAccount = mdiAccount;
  protected readonly mdiLogout = mdiLogout;

  protected signOut(): void {
    this.auth.logout();
    void this.router.navigateByUrl('/');
  }
}
