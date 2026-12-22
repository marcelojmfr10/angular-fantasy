import { Routes } from '@angular/router';

/** Todas exigen ADMIN: el guard está en `app.routes.ts`. */
export const adminRoutes: Routes = [
  {
    path: 'tournaments/new',
    title: 'admin.newTournament',
    loadComponent: () => import('./tournament-form').then((m) => m.TournamentForm),
  },
  {
    path: 'tournaments/:id/edit',
    title: 'admin.editTournament',
    loadComponent: () => import('./tournament-form').then((m) => m.TournamentForm),
  },
  {
    path: 'tournaments/:tournamentId/matches/new',
    title: 'admin.newMatch',
    loadComponent: () => import('./match-form').then((m) => m.MatchForm),
  },
  {
    path: 'tournaments/:id',
    title: 'admin.tournament',
    loadComponent: () => import('./tournament-page').then((m) => m.TournamentPage),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'matches' },
      {
        path: 'matches',
        title: 'admin.matches',
        loadComponent: () => import('./tournament-matches').then((m) => m.TournamentMatches),
      },
      {
        path: 'teams',
        title: 'admin.teams',
        loadComponent: () => import('./tournament-teams').then((m) => m.TournamentTeams),
      },
    ],
  },
  {
    path: 'matches/:id',
    title: 'admin.match',
    loadComponent: () => import('./match-page').then((m) => m.MatchPage),
  },
  {
    path: 'teams/new',
    title: 'admin.newTeam',
    loadComponent: () => import('./team-form').then((m) => m.TeamForm),
  },
  {
    path: 'teams/:id',
    title: 'admin.editTeam',
    loadComponent: () => import('./team-form').then((m) => m.TeamForm),
  },
  {
    path: 'countries/new',
    title: 'admin.newCountry',
    loadComponent: () => import('./country-form').then((m) => m.CountryForm),
  },
  {
    path: 'countries/:id',
    title: 'admin.editCountry',
    loadComponent: () => import('./country-form').then((m) => m.CountryForm),
  },
  {
    path: '',
    title: 'admin.title',
    loadComponent: () => import('./admin-page').then((m) => m.AdminPage),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'tournaments' },
      {
        path: 'tournaments',
        title: 'admin.tournaments',
        loadComponent: () => import('./tournaments').then((m) => m.Tournaments),
      },
      {
        path: 'teams',
        title: 'admin.teams',
        loadComponent: () => import('./teams').then((m) => m.Teams),
      },
      {
        path: 'countries',
        title: 'admin.countries',
        loadComponent: () => import('./countries').then((m) => m.Countries),
      },
      {
        path: 'users',
        title: 'admin.users',
        loadComponent: () => import('./users').then((m) => m.Users),
      },
    ],
  },
];
