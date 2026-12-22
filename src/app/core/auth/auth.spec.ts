import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { API_URL } from '../api/api-url';
import { User } from '../api/models';
import { authInterceptor } from './auth-interceptor';
import { AuthStore } from './auth-store';
import { adminGuard, authGuard, guestGuard, safeReturnUrl } from './guards';

@Component({ template: '' })
class Blank {}

const user: User = {
  id: 'u1',
  email: 'ana@example.com',
  firstName: 'Ana',
  lastName: 'Paz',
  phone: null,
  photoUrl: null,
  role: 'USER',
  countryId: 1,
};
const API = 'http://api.test/api';

function setup(saved?: { token: string; user: User }) {
  localStorage.clear();
  if (saved) localStorage.setItem('fantasy.session', JSON.stringify(saved));
  TestBed.configureTestingModule({
    providers: [
      { provide: API_URL, useValue: API },
      provideHttpClient(withInterceptors([authInterceptor])),
      provideHttpClientTesting(),
      provideRouter([
        { path: '', component: Blank },
        { path: 'login', component: Blank, canActivate: [guestGuard] },
        { path: 'groups/join', component: Blank, canActivate: [authGuard] },
        { path: 'admin', component: Blank, canActivate: [authGuard, adminGuard] },
      ]),
    ],
  });
  return {
    auth: TestBed.inject(AuthStore),
    http: TestBed.inject(HttpClient),
    backend: TestBed.inject(HttpTestingController),
    router: TestBed.inject(Router),
  };
}

describe('AuthStore', () => {
  it('signs in, remembers the session and signs out', async () => {
    const { auth, backend } = setup();
    const login = auth.login('ana@example.com', 'x');
    backend.expectOne(`${API}/auth/login`).flush({ accessToken: 't1', expiresIn: 60, user });
    await login;
    expect(auth.token()).toBe('t1');
    expect(auth.isAdmin()).toBe(false);
    expect(localStorage.getItem('fantasy.session')).toContain('t1');

    auth.logout();
    expect(auth.isAuthenticated()).toBe(false);
    expect(localStorage.getItem('fantasy.session')).toBeNull();
  });

  it('ignores a corrupt saved session', () => {
    localStorage.setItem('fantasy.session', '{oops');
    TestBed.configureTestingModule({});
    expect(TestBed.inject(AuthStore).isAuthenticated()).toBe(false);
  });

  it('refreshes the user and keeps the saved one when the network fails', async () => {
    const { auth, backend } = setup({ token: 't1', user });
    const failed = auth.refresh();
    backend.expectOne(`${API}/users/me`).error(new ProgressEvent('error'));
    await failed;
    expect(auth.user()?.role).toBe('USER');

    const ok = auth.refresh();
    backend.expectOne(`${API}/users/me`).flush({ ...user, role: 'ADMIN' });
    await ok;
    expect(auth.isAdmin()).toBe(true);
  });

  it('follows a sign out made in another tab', () => {
    const { auth } = setup({ token: 't1', user });
    localStorage.clear();
    window.dispatchEvent(new StorageEvent('storage', { key: 'fantasy.session' }));
    expect(auth.isAuthenticated()).toBe(false);
    expect(auth.replacedElsewhere()).toBe(true);
  });
});

describe('authInterceptor', () => {
  it('sends the token only to the API', () => {
    const { http, backend } = setup({ token: 't1', user });
    http.get(`${API}/groups`).subscribe();
    http.get('http://api.test/api-other').subscribe();
    expect(backend.expectOne(`${API}/groups`).request.headers.get('Authorization')).toBe(
      'Bearer t1',
    );
    expect(
      backend.expectOne('http://api.test/api-other').request.headers.has('Authorization'),
    ).toBe(false);
  });

  it('closes the session on a 401 without a domain code', () => {
    const { auth, http, backend } = setup({ token: 't1', user });
    http.get(`${API}/groups`).subscribe({ error: () => undefined });
    backend
      .expectOne(`${API}/groups`)
      .flush({ statusCode: 401 }, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isAuthenticated()).toBe(false);
  });

  it('keeps the session on a 401 with a domain code', () => {
    const { auth, http, backend } = setup({ token: 't1', user });
    http.get(`${API}/groups`).subscribe({ error: () => undefined });
    backend
      .expectOne(`${API}/groups`)
      .flush({ code: 'ERR006' }, { status: 401, statusText: 'Unauthorized' });
    expect(auth.isAuthenticated()).toBe(true);
  });

  it('a late 401 from an old token does not close the new session', async () => {
    const { auth, http, backend } = setup({ token: 'old', user });
    http.get(`${API}/groups`).subscribe({ error: () => undefined });
    const late = backend.expectOne(`${API}/groups`);
    const login = auth.login('a@b.c', 'x');
    backend.expectOne(`${API}/auth/login`).flush({ accessToken: 'new', expiresIn: 60, user });
    await login;
    late.flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(auth.token()).toBe('new');
  });
});

describe('when the token stops working', () => {
  const reject = (backend: HttpTestingController) =>
    backend.expectOne(`${API}/users/me`).flush({}, { status: 401, statusText: 'Unauthorized' });

  it('leaves a protected page and comes back later', async () => {
    const { auth, backend, router } = setup({ token: 't', user });
    await RouterTestingHarness.create('/groups/join?code=K7Q2MZ');
    const refresh = auth.refresh();
    reject(backend);
    await refresh;
    await vi.waitFor(() => expect(router.url).toMatch(/^\/login/));
    expect(router.parseUrl(router.url).queryParams['returnUrl']).toBe('/groups/join?code=K7Q2MZ');
    expect(localStorage.getItem('fantasy.invite')).toContain('K7Q2MZ');
  });

  it('keeps the destination when it happens while entering', async () => {
    const { auth, backend, router } = setup({ token: 't', user });
    const refresh = auth.refresh();
    const entering = router.navigateByUrl('/groups/join?code=K7Q2MZ');
    reject(backend);
    await Promise.all([refresh, entering]);
    await vi.waitFor(() => expect(router.url).toMatch(/^\/login/));
    expect(router.parseUrl(router.url).queryParams['returnUrl']).toBe('/groups/join?code=K7Q2MZ');
  });

  it('stays on a public page', async () => {
    const { auth, backend, router } = setup({ token: 't', user });
    await RouterTestingHarness.create('/');
    const refresh = auth.refresh();
    reject(backend);
    await refresh;
    await new Promise((done) => setTimeout(done));
    expect(auth.isAuthenticated()).toBe(false);
    expect(router.url).toBe('/');
  });
});

describe('guards', () => {
  it('send visitors to login and keep the invitation link', async () => {
    const { router } = setup();
    await RouterTestingHarness.create('/groups/join?code=K7Q2MZ');
    expect(router.parseUrl(router.url).queryParams['returnUrl']).toBe('/groups/join?code=K7Q2MZ');
  });

  it('send signed-in users from login to their destination', async () => {
    const { router } = setup({ token: 't', user });
    await RouterTestingHarness.create('/login?returnUrl=%2Fgroups%2Fjoin%3Fcode%3DK7Q2MZ');
    expect(router.url).toBe('/groups/join?code=K7Q2MZ');
  });

  it('keep regular users out of admin', async () => {
    const { router } = setup({ token: 't', user });
    await RouterTestingHarness.create('/admin');
    expect(router.url).toBe('/');
  });

  it('let administrators in', async () => {
    const { router } = setup({ token: 't', user: { ...user, role: 'ADMIN' } });
    await RouterTestingHarness.create('/admin');
    expect(router.url).toBe('/admin');
  });

  it.each([null, '', 'https://evil.test', '//evil.test', '/\\evil.test', '/\t/evil.test'])(
    'safeReturnUrl rejects %j',
    (url) => expect(safeReturnUrl(url)).toBe('/'),
  );
});
