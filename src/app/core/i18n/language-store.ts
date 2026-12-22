import { DOCUMENT, inject, Service, signal } from '@angular/core';
import { TranslocoService } from '@jsverse/transloco';
import { readStorage, STORAGE_KEYS, writeStorage } from '../storage';

export const LANGUAGES = ['es', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

const isLanguage = (value: string | null | undefined): value is Language =>
  LANGUAGES.includes(value as Language);

/** Idioma guardado o, si no hay, el primero del navegador que tengamos. Por defecto, español. */
export function initialLanguage(saved: string | null, preferred: readonly string[]): Language {
  if (isLanguage(saved)) return saved;
  return preferred.map((tag) => tag.toLowerCase().split('-')[0]).find(isLanguage) ?? 'es';
}

@Service()
export class LanguageStore {
  private readonly transloco = inject(TranslocoService);
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly state = signal<Language>(
    initialLanguage(readStorage(STORAGE_KEYS.language), navigator.languages),
  );
  readonly current = this.state.asReadonly();

  constructor() {
    this.apply(this.state());
  }

  set(language: Language): void {
    writeStorage(STORAGE_KEYS.language, language);
    this.apply(language);
  }

  private apply(language: Language): void {
    this.root.lang = language;
    this.transloco.setActiveLang(language);
    this.state.set(language);
  }
}
