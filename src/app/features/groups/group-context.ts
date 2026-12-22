import { httpResource } from '@angular/common/http';
import { computed, inject, Service, signal } from '@angular/core';
import { Group, Member } from '../../core/api/models';
import { AuthStore } from '../../core/auth/auth-store';
import { errorCode } from '../../core/errors/error-key';
import { Realtime } from '../../core/realtime/realtime';
import { keepLatest } from '../../shared/keep-latest';
import { reloader } from '../../shared/reloader';
import { canManage, GroupsApi } from './groups-api';

/** Grupo abierto y relación del usuario con él. Lo provee `GroupPage` para sus pestañas. */
@Service({ autoProvided: false })
export class GroupContext {
  private readonly api = inject(GroupsApi);
  private readonly auth = inject(AuthStore);
  readonly id = signal<number | null>(null);

  readonly resource = httpResource<Group>(() => (this.id() ? this.address() : undefined));
  readonly group = keepLatest(this.id, this.resource);

  readonly membership = httpResource<Member>(() =>
    this.id() && this.auth.isAuthenticated() ? `${this.address()}/members/me` : undefined,
  );
  readonly member = keepLatest(() => `${this.id()} ${this.auth.user()?.id}`, this.membership);
  /** 404: no pertenece. Otro error no permite afirmarlo. */
  readonly isOutsider = computed(() => errorCode(this.membership.error()) === 'ERR001');
  readonly manages = computed(() => canManage(this.auth.user(), this.group()));

  constructor() {
    const reloadGroup = reloader(this.resource);
    const reloadMembership = reloader(this.membership);
    inject(Realtime).watchGroup(this.id, {
      members: () => {
        reloadGroup();
        reloadMembership();
      },
    });
  }

  private address(): string {
    return `${this.api.url}/${this.id()}`;
  }
}
