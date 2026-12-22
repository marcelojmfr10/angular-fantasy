import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../api/api-url';
import { LoginResult, User } from '../api/models';
import type { Language } from '../i18n/language-store';

export interface Registration {
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  phone?: string;
  countryId: number;
  language: Language;
}

export type ProfileChanges = Pick<User, 'firstName' | 'lastName' | 'phone' | 'countryId'>;

/** Cuenta: autenticación y perfil propio. */
@Service()
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly url = inject(API_URL);

  login(email: string, password: string): Observable<LoginResult> {
    return this.http.post<LoginResult>(`${this.url}/auth/login`, { email, password });
  }

  register(data: Registration): Observable<User> {
    return this.http.post<User>(`${this.url}/auth/register`, data);
  }

  confirmEmail(token: string): Observable<void> {
    return this.http.post<void>(`${this.url}/auth/confirm-email`, { token });
  }

  resendConfirmation(email: string, language: Language): Observable<void> {
    return this.http.post<void>(`${this.url}/auth/resend-confirmation`, { email, language });
  }

  forgotPassword(email: string, language: Language): Observable<void> {
    return this.http.post<void>(`${this.url}/auth/forgot-password`, { email, language });
  }

  resetPassword(token: string, newPassword: string): Observable<void> {
    return this.http.post<void>(`${this.url}/auth/reset-password`, { token, newPassword });
  }

  me(): Observable<User> {
    return this.http.get<User>(`${this.url}/users/me`);
  }

  updateProfile(changes: ProfileChanges): Observable<User> {
    return this.http.patch<User>(`${this.url}/users/me`, changes);
  }

  changePassword(currentPassword: string, newPassword: string): Observable<void> {
    return this.http.post<void>(`${this.url}/users/me/password`, { currentPassword, newPassword });
  }
}
