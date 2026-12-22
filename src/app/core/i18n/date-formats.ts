import { computed, inject, Service } from '@angular/core';
import { Language, LanguageStore } from './language-store';

const DAY_MS = 24 * 60 * 60 * 1000;

/** Variante regional del navegador para el idioma elegido (es-GT, en-GB): decide 12 o 24 horas. */
export function regionalTag(language: Language, preferred: readonly string[]): string {
  return preferred.find((tag) => tag.toLowerCase().split('-')[0] === language) ?? language;
}

/** Días de calendario locales entre dos fechas (0 = el mismo día), también con cambio de hora. */
export function calendarDays(from: Date, to: Date): number {
  const midnight = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  return Math.round((midnight(to) - midnight(from)) / DAY_MS);
}

/** Fechas en la zona horaria del usuario y en el idioma elegido. */
@Service()
export class DateFormats {
  private readonly language = inject(LanguageStore);
  private readonly formats = computed(() => {
    const tag = regionalTag(this.language.current(), navigator.languages);
    return {
      tag,
      day: new Intl.DateTimeFormat(tag, { weekday: 'long', day: 'numeric', month: 'long' }),
      dayAndYear: new Intl.DateTimeFormat(tag, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
      time: new Intl.DateTimeFormat(tag, { timeStyle: 'short' }),
      relative: new Intl.RelativeTimeFormat(tag, { numeric: 'auto' }),
    };
  });

  /** "Hoy", "Mañana", "Ayer" o "Sábado, 14 de junio" (con el año si no es el actual). */
  day(iso: string, now = new Date()): string {
    const date = new Date(iso);
    const days = calendarDays(now, date);
    const { tag, day, dayAndYear, relative } = this.formats();
    const long = date.getFullYear() === now.getFullYear() ? day : dayAndYear;
    const text = Math.abs(days) <= 1 ? relative.format(days, 'day') : long.format(date);
    return text.charAt(0).toLocaleUpperCase(tag) + text.slice(1);
  }

  time(iso: string): string {
    return this.formats().time.format(new Date(iso));
  }
}
