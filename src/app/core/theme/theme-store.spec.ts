import { TestBed } from '@angular/core/testing';
import { ThemeStore } from './theme-store';

describe('ThemeStore', () => {
  beforeEach(() => localStorage.clear());

  it('follows the system by default', () => {
    expect(TestBed.inject(ThemeStore).mode()).toBe('system');
    expect(document.documentElement.dataset['theme']).toBeUndefined();
  });

  it('applies and remembers the chosen theme', () => {
    TestBed.inject(ThemeStore).set('dark');
    expect(document.documentElement.dataset['theme']).toBe('dark');

    TestBed.resetTestingModule();
    expect(TestBed.inject(ThemeStore).mode()).toBe('dark');
  });

  it('returning to the system removes the saved choice', () => {
    const store = TestBed.inject(ThemeStore);
    store.set('light');
    store.set('system');
    expect(localStorage.getItem('fantasy.theme')).toBeNull();
    expect(document.documentElement.dataset['theme']).toBeUndefined();
  });

  it('ignores a corrupt saved value', () => {
    localStorage.setItem('fantasy.theme', 'neon');
    expect(TestBed.inject(ThemeStore).mode()).toBe('system');
  });
});
