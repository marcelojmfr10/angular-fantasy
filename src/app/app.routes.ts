import { Routes } from '@angular/router';
import { authGuard, guestGuard } from './core/auth/guards';

/** `title` es una clave de traducción (TranslatedTitleStrategy). */
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'nav.home',
    loadComponent: () => import('./features/home/home').then((m) => m.Home),
  },
  {
    path: 'login',
    title: 'auth.signIn',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/login').then((m) => m.Login),
  },
  {
    path: 'register',
    title: 'auth.signUp',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/register').then((m) => m.Register),
  },
  {
    path: 'forgot-password',
    title: 'auth.forgotTitle',
    canActivate: [guestGuard],
    loadComponent: () => import('./features/auth/forgot-password').then((m) => m.ForgotPassword),
  },
  {
    path: 'resend-confirmation',
    title: 'auth.confirmTitle',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/resend-confirmation').then((m) => m.ResendConfirmation),
  },
  {
    path: 'confirm-email',
    title: 'auth.confirmTitle',
    loadComponent: () => import('./features/auth/confirm-email').then((m) => m.ConfirmEmail),
  },
  {
    path: 'reset-password',
    title: 'auth.resetTitle',
    loadComponent: () => import('./features/auth/reset-password').then((m) => m.ResetPassword),
  },
  {
    path: 'profile',
    title: 'profile.title',
    canActivate: [authGuard],
    loadComponent: () => import('./features/profile/profile').then((m) => m.Profile),
  },
  {
    path: '**',
    title: 'notFound.title',
    loadComponent: () => import('./features/not-found').then((m) => m.NotFound),
  },
];
