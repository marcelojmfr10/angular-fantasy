import { TestBed } from '@angular/core/testing';
import { calendarDays, DateFormats, regionalTag } from './date-formats';
import { LanguageStore } from './language-store';

describe('dates', () => {
  it('adds the year only when it is another one', () => {
    TestBed.configureTestingModule({
      providers: [{ provide: LanguageStore, useValue: { current: () => 'es' } }],
    });
    const dates = TestBed.inject(DateFormats);
    const now = new Date(2028, 5, 1);
    expect(dates.day(new Date(2028, 5, 14, 12).toISOString(), now)).toBe('Miércoles, 14 de junio');
    expect(dates.day(new Date(2031, 5, 14, 12).toISOString(), now)).toBe(
      'Sábado, 14 de junio de 2031',
    );
    expect(dates.day(new Date(2028, 5, 2, 1).toISOString(), now)).toBe('Mañana');
  });

  it('uses the regional variant of the chosen language', () => {
    expect(regionalTag('es', ['en-US', 'es-GT'])).toBe('es-GT');
    expect(regionalTag('en', ['es-GT'])).toBe('en');
  });

  it('counts calendar days, not 24-hour periods', () => {
    const night = new Date(2028, 5, 14, 23, 50);
    expect(calendarDays(night, new Date(2028, 5, 15, 0, 10))).toBe(1);
    expect(calendarDays(night, new Date(2028, 5, 14, 0, 10))).toBe(0);
    expect(calendarDays(night, new Date(2028, 5, 13, 23, 59))).toBe(-1);
  });
});
