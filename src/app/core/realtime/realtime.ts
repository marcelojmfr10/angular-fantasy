import {
  computed,
  DestroyRef,
  DOCUMENT,
  effect,
  inject,
  InjectionToken,
  Service,
  signal,
  untracked,
} from '@angular/core';
import type { Socket } from 'socket.io-client';
import { API_URL } from '../api/api-url';
import { AuthStore } from '../auth/auth-store';

/** Agrupa ráfagas: varios avisos seguidos provocan una sola recarga. */
export const BURST_MS = 300;
/** Un corte más breve no se muestra. */
export const OFFLINE_AFTER_MS = 3000;
/** Si la suscripción tarda más, algo pudo cambiar entre la carga por REST y ella. */
export const SLOW_MS = 500;
const RETRY_MS = 2000;

type Token = () => string | null;
type OpenSocket = (url: string, token: Token) => Promise<Socket>;

/** Se descarga aparte, cuando la primera pantalla necesita avisos. */
export const OPEN_SOCKET = new InjectionToken<OpenSocket>('OPEN_SOCKET', {
  factory: () => async (url, token) => {
    const { io } = await import('socket.io-client');
    return io(url, {
      autoConnect: false,
      transports: ['websocket', 'polling'],
      tryAllTransports: true,
      // Un proxy puede aceptar la conexión y cerrarla sin saludo: no esperar los 20 s por defecto.
      timeout: 8000,
      auth: (send) => send(token() ? { token: token() } : {}),
    });
  },
});

export interface GroupListeners {
  /** Cambió un partido del torneo: horario, resultado o puntos. */
  match?: () => void;
  members?: () => void;
}

/**
 * Avisos de la API. Solo dicen qué cambió: quien escucha vuelve a pedir los datos por REST. Tras
 * un corte se avisa a todos, porque pudo perderse algún cambio.
 */
@Service()
export class Realtime {
  private readonly auth = inject(AuthStore);
  private readonly open = inject(OPEN_SOCKET);
  private readonly url = `${new URL(inject(API_URL), inject(DOCUMENT).location.origin).origin}/realtime`;

  private readonly groups = new Map<number, Set<GroupListeners>>();
  /** Cuándo se pidió cada suscripción aún sin confirmar. */
  private readonly requested = new Map<number, number>();
  private readonly mine = new Set<() => void>();
  private readonly pending = new Set<() => void>();
  private flushTimer: ReturnType<typeof setTimeout> | undefined;
  private offlineTimer: ReturnType<typeof setTimeout> | undefined;
  private retryTimer: ReturnType<typeof setTimeout> | undefined;

  private socket: Socket | undefined;
  private opening = false;
  private startedAt = 0;
  private destroyed = false;
  /** Hubo un corte: al volver hay que recargar. */
  private missed = false;
  private readonly down = signal(false);
  readonly offline = this.down.asReadonly();

  constructor() {
    // Otra sesión, otra conexión: la API identifica al usuario al conectar.
    let first = true;
    const token = computed(() => this.auth.token());
    effect(() => {
      token();
      if (!first && this.socket) {
        this.missed = true;
        this.socket.disconnect().connect();
      }
      first = false;
    });
    inject(DestroyRef).onDestroy(() => {
      this.destroyed = true;
      clearTimeout(this.flushTimer);
      clearTimeout(this.offlineTimer);
      clearTimeout(this.retryTimer);
      this.socket?.disconnect();
    });
  }

  /** Escucha un grupo mientras viva el componente. Llamar en un contexto de inyección. */
  watchGroup(id: () => number | null, listeners: GroupListeners): void {
    effect((onCleanup) => {
      const groupId = id();
      if (!groupId) return;
      untracked(() => this.addGroup(groupId, listeners));
      onCleanup(() => this.removeGroup(groupId, listeners));
    });
  }

  /** Avisa cuando cambia la lista de grupos del usuario. Llamar en un contexto de inyección. */
  watchMyGroups(listener: () => void): void {
    this.mine.add(listener);
    void this.start();
    inject(DestroyRef).onDestroy(() => {
      this.mine.delete(listener);
      this.pending.delete(listener);
    });
  }

  private addGroup(id: number, listeners: GroupListeners): void {
    const current = this.groups.get(id);
    if (current) {
      current.add(listeners);
      return;
    }
    this.groups.set(id, new Set([listeners]));
    this.requested.set(id, Date.now());
    // Sin conexión no se envía: al conectar se suscriben todos.
    if (this.socket?.connected) this.subscribe(id);
    void this.start();
  }

  private removeGroup(id: number, listeners: GroupListeners): void {
    if (listeners.match) this.pending.delete(listeners.match);
    if (listeners.members) this.pending.delete(listeners.members);
    const current = this.groups.get(id);
    current?.delete(listeners);
    if (current?.size !== 0) return;
    this.groups.delete(id);
    this.requested.delete(id);
    if (this.socket?.connected) this.socket.emit('unsubscribeGroup', { groupId: id });
  }

  private async start(): Promise<void> {
    if (this.socket || this.opening) return;
    this.opening = true;
    this.startedAt ||= Date.now();
    try {
      const socket = await this.open(this.url, this.auth.token);
      if (this.destroyed) return;
      this.socket = socket;
      this.listen(socket);
      socket.connect();
    } catch {
      // No se pudo descargar el cliente: se intenta de nuevo.
      this.lost();
      this.retry(() => void this.start());
    } finally {
      this.opening = false;
    }
  }

  private listen(socket: Socket): void {
    socket.on('connect', () => {
      clearTimeout(this.offlineTimer);
      this.offlineTimer = undefined;
      this.down.set(false);
      const missed = this.missed;
      const slow = this.startedAt > 0 && Date.now() - this.startedAt > SLOW_MS;
      this.missed = false;
      this.startedAt = 0;
      for (const id of this.groups.keys()) this.subscribe(id, missed);
      if (missed || slow) this.notify([...this.mine]);
    });
    socket.on('connect_error', () => {
      this.lost();
      // Si la API rechaza la conexión, socket.io no reintenta solo.
      if (!socket.active) this.retry(() => socket.connect());
    });
    socket.on('disconnect', (reason) => {
      if (reason === 'io client disconnect') return;
      this.lost();
      if (reason === 'io server disconnect') this.retry(() => socket.connect());
    });
    socket.on('matchChanged', () => this.notifyGroups('match'));
    socket.on('membersChanged', ({ groupId }: { groupId: number }) =>
      this.notify([...(this.groups.get(groupId) ?? [])].map(({ members }) => members)),
    );
    socket.on('groupsChanged', () => this.notify([...this.mine]));
  }

  /** Tras un corte o una espera, recarga cuando la suscripción ya está activa: sin huecos. */
  private subscribe(id: number, missed = false): void {
    this.socket?.emit('subscribeGroup', { groupId: id }, () => {
      const slow = Date.now() - (this.requested.get(id) ?? Date.now()) > SLOW_MS;
      this.requested.delete(id);
      if (!missed && !slow) return;
      for (const { match, members } of this.groups.get(id) ?? []) this.notify([match, members]);
    });
  }

  private notifyGroups(kind: keyof GroupListeners): void {
    for (const watchers of this.groups.values()) {
      this.notify([...watchers].map((listeners) => listeners[kind]));
    }
  }

  private notify(listeners: ((() => void) | undefined)[]): void {
    for (const listener of listeners) if (listener) this.pending.add(listener);
    if (this.pending.size === 0) return;
    this.flushTimer ??= setTimeout(() => {
      this.flushTimer = undefined;
      const ready = [...this.pending];
      this.pending.clear();
      for (const listener of ready) listener();
    }, BURST_MS);
  }

  private lost(): void {
    this.missed = true;
    this.offlineTimer ??= setTimeout(() => this.down.set(true), OFFLINE_AFTER_MS);
  }

  private retry(action: () => void): void {
    clearTimeout(this.retryTimer);
    this.retryTimer = setTimeout(action, RETRY_MS);
  }
}
