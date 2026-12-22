import { Routes } from '@angular/router';

/** `title` es una clave de traducción (TranslatedTitleStrategy). */
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'nav.home',
    loadComponent: () => import('./features/home/home').then((m) => m.Home),
  },
  {
    path: '**',
    title: 'notFound.title',
    loadComponent: () => import('./features/not-found').then((m) => m.NotFound),
  },
];
