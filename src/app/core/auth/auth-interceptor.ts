import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { API_URL } from '../api/api-url';
import { errorCode } from '../errors/error-key';
import { AuthStore } from './auth-store';

/**
 * Agrega el token solo a la API. Un 401 sin código de dominio significa que el token ya no sirve:
 * cierra la sesión. Con código (ERR006, ERR007...) es un error del formulario.
 */
export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const apiUrl = inject(API_URL);
  const auth = inject(AuthStore);
  const router = inject(Router);
  const token = auth.token();

  if (!token || !request.url.startsWith(`${apiUrl}/`)) return next(request);

  return next(request.clone({ setHeaders: { Authorization: `Bearer ${token}` } })).pipe(
    catchError((error: unknown) => {
      const rejected =
        error instanceof HttpErrorResponse && error.status === 401 && errorCode(error) === null;
      // Una respuesta tardía de una sesión anterior no cierra la nueva.
      if (rejected && auth.token() === token) {
        auth.logout();
        void router.navigate(['/login'], { queryParams: { returnUrl: router.url } });
      }
      return throwError(() => error);
    }),
  );
};
