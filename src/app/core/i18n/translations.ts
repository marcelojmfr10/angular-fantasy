import { provideTransloco, Translation, TranslocoLoader } from '@jsverse/transloco';
import { EnvironmentProviders, isDevMode, Service } from '@angular/core';
import { LANGUAGES } from './language-store';

/** Cada idioma es un chunk aparte con hash: solo se descarga el que se usa. */
@Service()
export class BundledTranslations implements TranslocoLoader {
  async getTranslation(language: string): Promise<Translation> {
    const file =
      language === 'en'
        ? await import('../../../i18n/en.json')
        : await import('../../../i18n/es.json');
    return file.default;
  }
}

export function provideTranslations(): EnvironmentProviders[] {
  return provideTransloco({
    config: {
      availableLangs: [...LANGUAGES],
      defaultLang: 'es',
      reRenderOnLangChange: true,
      prodMode: !isDevMode(),
    },
    loader: BundledTranslations,
  });
}
