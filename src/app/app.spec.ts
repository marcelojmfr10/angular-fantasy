import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router } from '@angular/router';
import { App } from './app';
import { appConfig } from './app.config';
import { LanguageStore } from './core/i18n/language-store';

describe('App', () => {
  it('opens the home page and changes language without reloading', async () => {
    localStorage.setItem('fantasy.language', 'es');
    TestBed.configureTestingModule({
      providers: [...appConfig.providers, provideHttpClientTesting()],
    });
    const fixture = TestBed.createComponent(App);
    const element = fixture.nativeElement as HTMLElement;
    await TestBed.inject(Router).navigateByUrl('/');
    const heading = () => element.querySelector('h1')?.textContent;

    await vi.waitFor(() => expect(heading()).toBe('Acierta el marcador exacto'));
    expect(document.title).toBe('Inicio | Fantasy');

    TestBed.inject(LanguageStore).set('en');
    await vi.waitFor(() => expect(heading()).toBe('Call the exact score'));
    await vi.waitFor(() => expect(document.title).toBe('Home | Fantasy'));
    expect(document.documentElement.lang).toBe('en');
  });
});
