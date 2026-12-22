import { Clipboard } from '@angular/cdk/clipboard';
import { httpResource } from '@angular/common/http';
import { Component, computed, DOCUMENT, inject, input, numberAttribute } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { Group, Member } from '../../core/api/models';
import { AuthStore } from '../../core/auth/auth-store';
import { errorCode } from '../../core/errors/error-key';
import { Emblem } from '../../shared/emblem';
import { LoadState } from '../../shared/list/load-state';
import { Notifier } from '../../shared/notifier';
import { GroupMembers } from './group-members';
import { canManage, GroupsApi } from './groups-api';

@Component({
  selector: 'app-group-page',
  imports: [Emblem, GroupMembers, LoadState, MatButton, RouterLink, TranslocoDirective],
  templateUrl: './group-page.html',
  styleUrl: './group-page.scss',
})
export class GroupPage {
  private readonly api = inject(GroupsApi);
  private readonly auth = inject(AuthStore);
  private readonly clipboard = inject(Clipboard);
  private readonly notifier = inject(Notifier);
  private readonly origin = inject(DOCUMENT).location.origin;

  readonly id = input.required({ transform: numberAttribute });

  protected readonly resource = httpResource<Group>(() => `${this.api.url}/${this.id()}`);
  protected readonly group = computed(() =>
    this.resource.hasValue() ? this.resource.value() : undefined,
  );
  protected readonly membership = httpResource<Member>(
    () => `${this.api.url}/${this.id()}/members/me`,
  );
  protected readonly member = computed(() =>
    this.membership.hasValue() ? this.membership.value() : undefined,
  );
  /** 404: no pertenece. Otro error no permite afirmarlo. */
  protected readonly isOutsider = computed(() => errorCode(this.membership.error()) === 'ERR001');
  protected readonly manages = computed(() => canManage(this.auth.user(), this.group()));
  protected readonly code = rxResource({
    params: () => this.member()?.groupId,
    stream: ({ params }) => this.api.code(params),
  });

  protected copyLink(code: string): void {
    const copied = this.clipboard.copy(`${this.origin}/groups/join?code=${code}`);
    this.notifier.show(copied ? 'groups.linkCopied' : 'groups.linkNotCopied');
  }
}
