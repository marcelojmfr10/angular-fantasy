import { computed, DestroyRef, DOCUMENT, inject, Service, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { User } from '../api/models';
import { readStorage, STORAGE_KEYS, writeStorage } from '../storage';
import { AuthApi } from './auth-api';

interface Session {
  token: string;
  user: User;
}

function parseSession(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const value = JSON.parse(raw) as Partial<Session> | null;
    return typeof value?.token === 'string' && typeof value.user?.id === 'string'
      ? (value as Session)
      : null;
  } catch {
    return null;
  }
}

/**
 * Sesión actual. El usuario guardado permite abrir la app sin esperar a la API; `refresh()` lo
 * actualiza después. El rol solo decide qué se muestra: los permisos los aplica la API.
 */
@Service()
export class AuthStore {
  private readonly api = inject(AuthApi);
  private readonly session = signal(parseSession(readStorage(STORAGE_KEYS.session)));

  readonly token = computed(() => this.session()?.token ?? null);
  readonly user = computed(() => this.session()?.user ?? null);
  readonly isAuthenticated = computed(() => this.session() !== null);
  readonly isAdmin = computed(() => this.user()?.role === 'ADMIN');

  private readonly replaced = signal(false);
  /** En otra pestaña se cerró la sesión o entró otra persona: lo que hay en pantalla no es suyo. */
  readonly replacedElsewhere = this.replaced.asReadonly();

  constructor() {
    // Entrar o salir en otra pestaña también cuenta en esta.
    const window = inject(DOCUMENT).defaultView;
    const sync = (event: StorageEvent) => {
      if (event.key === STORAGE_KEYS.session || event.key === null) {
        const before = this.user()?.id;
        this.session.set(parseSession(readStorage(STORAGE_KEYS.session)));
        if (before && before !== this.user()?.id) this.replaced.set(true);
      }
    };
    window?.addEventListener('storage', sync);
    inject(DestroyRef).onDestroy(() => window?.removeEventListener('storage', sync));
  }

  async login(email: string, password: string): Promise<User> {
    const { accessToken, user } = await firstValueFrom(this.api.login(email, password));
    this.save({ token: accessToken, user });
    return user;
  }

  logout(): void {
    this.save(null);
  }

  setUser(user: User): void {
    const current = this.session();
    if (current) this.save({ ...current, user });
  }

  /** Vuelve a leer el usuario. Si falla la red, se conserva el guardado. */
  async refresh(): Promise<void> {
    const token = this.token();
    if (!token) return;
    try {
      const user = await firstValueFrom(this.api.me());
      if (this.token() === token) this.setUser(user);
    } catch {
      // Un 401 ya cerró la sesión en el interceptor.
    }
  }

  private save(session: Session | null): void {
    writeStorage(STORAGE_KEYS.session, session && JSON.stringify(session));
    this.session.set(session);
  }
}
