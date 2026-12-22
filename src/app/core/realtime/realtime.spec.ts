import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import type { Socket } from 'socket.io-client';
import { API_URL } from '../api/api-url';
import { AuthStore } from '../auth/auth-store';
import {
  BURST_MS,
  GroupListeners,
  OFFLINE_AFTER_MS,
  OPEN_SOCKET,
  Realtime,
  SLOW_MS,
} from './realtime';

class FakeSocket {
  connected = false;
  active = true;
  readonly sent: string[] = [];
  private readonly handlers = new Map<string, (data?: unknown) => void>();

  on(event: string, handler: (data?: unknown) => void) {
    this.handlers.set(event, handler);
  }
  receive(event: string, data?: unknown) {
    this.handlers.get(event)?.(data);
  }
  connect() {
    this.connected = true;
    this.receive('connect');
    return this;
  }
  disconnect() {
    this.drop('io client disconnect');
    return this;
  }
  drop(reason = 'transport close') {
    this.connected = false;
    this.receive('disconnect', reason);
  }
  emit(event: string, { groupId }: { groupId: number }, ack?: () => void) {
    this.sent.push(`${event} ${groupId}`);
    ack?.();
  }
}

async function setup() {
  const socket = new FakeSocket();
  const token = signal<string | null>('one');
  const open = vi.fn(() => Promise.resolve(socket as unknown as Socket));
  TestBed.configureTestingModule({
    providers: [
      { provide: API_URL, useValue: 'http://api.test/api' },
      { provide: AuthStore, useValue: { token } },
      { provide: OPEN_SOCKET, useValue: open },
    ],
  });
  const realtime = TestBed.inject(Realtime);
  const watch = (id: () => number | null, listeners: GroupListeners) =>
    TestBed.runInInjectionContext(() => realtime.watchGroup(id, listeners));
  const settle = async () => {
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(BURST_MS);
  };
  return { socket, token, open, realtime, watch, settle };
}

describe('Realtime', () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it('connects to the API origin only when something listens', async () => {
    const { open, watch, settle } = await setup();
    await settle();
    expect(open).not.toHaveBeenCalled();
    watch(() => 1, {});
    await settle();
    expect(open).toHaveBeenCalledExactlyOnceWith('http://api.test/realtime', expect.anything());
  });

  it('subscribes once per group and leaves with the last listener', async () => {
    const { socket, watch, settle } = await setup();
    const [a, b] = [signal<number | null>(1), signal<number | null>(1)];
    watch(a, {});
    watch(b, {});
    await settle();
    expect(socket.sent).toEqual(['subscribeGroup 1']);
    a.set(null);
    await settle();
    expect(socket.sent).toHaveLength(1);
    b.set(2);
    await settle();
    expect(socket.sent.slice(1)).toEqual(['unsubscribeGroup 1', 'subscribeGroup 2']);
  });

  it('turns a burst into one call, only for the affected group', async () => {
    const { socket, watch, settle } = await setup();
    const [one, two] = [
      { match: vi.fn(), members: vi.fn() },
      { match: vi.fn(), members: vi.fn() },
    ];
    watch(() => 1, one);
    watch(() => 2, two);
    await settle();
    socket.receive('membersChanged', { groupId: 1 });
    socket.receive('membersChanged', { groupId: 1 });
    await settle();
    expect(one.members).toHaveBeenCalledOnce();
    expect(two.members).not.toHaveBeenCalled();
    socket.receive('matchChanged', { tournamentId: 5, matchId: 9 });
    await settle();
    expect(one.match).toHaveBeenCalledOnce();
    expect(two.match).toHaveBeenCalledOnce();
  });

  it('subscribes again and reloads everything after a cut, not on the first connection', async () => {
    const { socket, realtime, watch, settle } = await setup();
    const listeners = { match: vi.fn(), members: vi.fn() };
    const mine = vi.fn();
    watch(() => 1, listeners);
    TestBed.runInInjectionContext(() => realtime.watchMyGroups(mine));
    await settle();
    expect(listeners.match).not.toHaveBeenCalled();
    socket.drop();
    socket.connect();
    await settle();
    expect(socket.sent).toEqual(['subscribeGroup 1', 'subscribeGroup 1']);
    for (const listener of [listeners.match, listeners.members, mine]) {
      expect(listener).toHaveBeenCalledOnce();
    }
  });

  it('reloads after a slow first connection: something may have changed meanwhile', async () => {
    const { socket, open, watch, settle } = await setup();
    open.mockImplementation(async () => {
      await new Promise((done) => setTimeout(done, SLOW_MS + 1));
      return socket as unknown as Socket;
    });
    const match = vi.fn();
    watch(() => 1, { match });
    TestBed.tick();
    await vi.advanceTimersByTimeAsync(SLOW_MS + 1);
    await settle();
    expect(match).toHaveBeenCalledOnce();
  });

  it('shows a cut only when it lasts', async () => {
    const { socket, realtime, watch, settle } = await setup();
    watch(() => 1, {});
    await settle();
    socket.drop();
    await vi.advanceTimersByTimeAsync(OFFLINE_AFTER_MS - 1);
    expect(realtime.offline()).toBe(false);
    await vi.advanceTimersByTimeAsync(1);
    expect(realtime.offline()).toBe(true);
    socket.connect();
    expect(realtime.offline()).toBe(false);
  });

  it('reconnects with the new session', async () => {
    const { socket, token, realtime, watch, settle } = await setup();
    watch(() => 1, {});
    await settle();
    token.set('two');
    await settle();
    expect(socket.connected).toBe(true);
    expect(socket.sent).toHaveLength(2);
    await vi.advanceTimersByTimeAsync(OFFLINE_AFTER_MS);
    expect(realtime.offline()).toBe(false);
  });
});
