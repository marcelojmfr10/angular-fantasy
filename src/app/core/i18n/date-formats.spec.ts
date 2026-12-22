import { calendarDays, regionalTag } from './date-formats';

describe('dates', () => {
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
