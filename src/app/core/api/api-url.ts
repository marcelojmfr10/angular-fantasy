import { InjectionToken } from '@angular/core';
import { environment } from '../../../environments/environment';

/** Base de la API, sin barra final. */
export const API_URL = new InjectionToken<string>('API_URL', {
  factory: () => environment.apiUrl,
});
