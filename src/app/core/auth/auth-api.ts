import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../api/api-url';
import { LoginResult, User } from '../api/models';

@Service()
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly url = inject(API_URL);

  login(email: string, password: string): Observable<LoginResult> {
    return this.http.post<LoginResult>(`${this.url}/auth/login`, { email, password });
  }

  me(): Observable<User> {
    return this.http.get<User>(`${this.url}/users/me`);
  }
}
