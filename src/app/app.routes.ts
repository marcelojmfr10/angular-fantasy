import { inject } from '@angular/core';
import { Routes } from '@angular/router';
import { AuthStore } from './core/auth/auth-store';
import { adminGuard, authGuard, guestGuard } from './core/auth/guards';
import type { MyPredictions } from './features/predictions/my-predictions';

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
    path: 'groups/new',
    title: 'groups.create',
    canActivate: [authGuard],
    loadComponent: () => import('./features/groups/group-form').then((m) => m.GroupForm),
  },
  {
    path: 'groups/join',
    title: 'groups.join',
    canActivate: [authGuard],
    loadComponent: () => import('./features/groups/join-group').then((m) => m.JoinGroup),
  },
  {
    path: 'groups/:id/edit',
    title: 'groups.edit',
    canActivate: [authGuard],
    loadComponent: () => import('./features/groups/group-edit').then((m) => m.GroupEdit),
  },
  {
    path: 'groups/:id/matches/:matchId',
    title: 'predictions.everyone',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/predictions/match-predictions').then((m) => m.MatchPredictions),
  },
  {
    path: 'groups/:id',
    title: 'groups.title',
    loadComponent: () => import('./features/groups/group-page').then((m) => m.GroupPage),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: () => (inject(AuthStore).isAuthenticated() ? 'predictions' : 'positions'),
      },
      {
        path: 'predictions',
        title: 'groups.tabs.predictions',
        canActivate: [authGuard],
        canDeactivate: [(page: MyPredictions | null) => page?.confirmLeave() ?? true],
        loadComponent: () =>
          import('./features/predictions/my-predictions').then((m) => m.MyPredictions),
      },
      {
        path: 'positions',
        title: 'groups.tabs.positions',
        loadComponent: () => import('./features/predictions/positions').then((m) => m.Positions),
      },
      {
        path: 'balance',
        title: 'groups.tabs.balance',
        canActivate: [authGuard],
        loadComponent: () => import('./features/predictions/balance').then((m) => m.Balance),
      },
      {
        path: 'members',
        title: 'groups.tabs.members',
        canActivate: [authGuard],
        loadComponent: () => import('./features/groups/group-members').then((m) => m.GroupMembers),
      },
    ],
  },
  {
    path: 'admin',
    canActivate: [authGuard, adminGuard],
    loadChildren: () => import('./features/admin/admin.routes').then((m) => m.adminRoutes),
  },
  {
    path: '**',
    title: 'notFound.title',
    loadComponent: () => import('./features/not-found').then((m) => m.NotFound),
  },
];
