import { provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  provideRouter,
  TitleStrategy,
  withComponentInputBinding,
  withInMemoryScrolling,
} from '@angular/router';
import { routes } from './app.routes';
import { authInterceptor } from './core/auth/auth-interceptor';
import { AuthStore } from './core/auth/auth-store';
import { LanguageStore } from './core/i18n/language-store';
import { TranslatedTitleStrategy } from './core/i18n/title-strategy';
import { provideTranslations } from './core/i18n/translations';
import { ThemeStore } from './core/theme/theme-store';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withInterceptors([authInterceptor])),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({ scrollPositionRestoration: 'enabled' }),
    ),
    { provide: TitleStrategy, useClass: TranslatedTitleStrategy },
    provideTranslations(),
    provideAppInitializer(() => {
      inject(ThemeStore);
      inject(LanguageStore);
      // Sin esperar: la app abre con el usuario guardado y se actualiza al responder la API.
      void inject(AuthStore).refresh();
    }),
  ],
};
