import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthStore } from './auth-store';
import { rememberInvite } from './pending-invite';

/** Solo rutas internas: evita que un enlace lleve a otro sitio después de entrar. */
export function safeReturnUrl(url: string | null | undefined): string {
  return url && /^\/(?![/\\])/.test(url) && !/[\t\r\n\\]/.test(url) ? url : '/';
}

/** Exige sesión y recuerda a dónde iba el usuario. */
export const authGuard: CanActivateFn = (_route, state) => {
  if (inject(AuthStore).isAuthenticated()) return true;
  rememberInvite(state.url);
  return inject(Router).createUrlTree(['/login'], { queryParams: { returnUrl: state.url } });
};

/** Exige ADMIN. Usar después de `authGuard`. */
export const adminGuard: CanActivateFn = () =>
  inject(AuthStore).isAdmin() || inject(Router).createUrlTree(['/']);

/** Para login y registro: con sesión, continúa al destino. */
export const guestGuard: CanActivateFn = (route) =>
  !inject(AuthStore).isAuthenticated() ||
  inject(Router).parseUrl(safeReturnUrl(route.queryParamMap.get('returnUrl')));
