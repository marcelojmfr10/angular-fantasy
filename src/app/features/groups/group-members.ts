import { Component, inject, signal } from '@angular/core';
import { MatSlideToggle, MatSlideToggleChange } from '@angular/material/slide-toggle';
import { TranslocoDirective } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { Member } from '../../core/api/models';
import { AuthStore } from '../../core/auth/auth-store';
import { Realtime } from '../../core/realtime/realtime';
import { Avatar } from '../../shared/avatar';
import { List } from '../../shared/list/list';
import { Paged } from '../../shared/list/paged';
import { Notifier } from '../../shared/notifier';
import { AddMember } from './add-member';
import { GroupContext } from './group-context';
import { GroupsApi } from './groups-api';

@Component({
  selector: 'app-group-members',
  imports: [AddMember, Avatar, List, MatSlideToggle, TranslocoDirective],
  template: `
    <ng-container *transloco="let t; prefix: 'groups'">
      @if (auth.isAdmin()) {
        <app-add-member [groupId]="context.id()!" (added)="members.reload()" />
      }
      <app-list [list]="members" [searchLabel]="t('searchMember')">
        <ul class="rows">
          @for (member of members.items(); track member.id) {
            <li class="row">
              <app-avatar [person]="member.user" />
              <span class="row-text">
                <strong>{{ member.user.firstName }} {{ member.user.lastName }}</strong>
                @if (member.user.id === group()?.adminId) {
                  <span class="hint">{{ t('administrator') }}</span>
                }
              </span>
              @if (manages() || !member.isActive) {
                <span class="hint">{{ t(member.isActive ? 'active' : 'waiting') }}</span>
              }
              @if (manages()) {
                <mat-slide-toggle
                  labelPosition="before"
                  [checked]="member.isActive"
                  [disabled]="saving() === member.id"
                  [aria-label]="
                    t('activate', { name: member.user.firstName + ' ' + member.user.lastName })
                  "
                  (change)="toggle(member, $event)"
                />
              }
            </li>
          }
        </ul>
      </app-list>
    </ng-container>
  `,
})
export class GroupMembers {
  private readonly api = inject(GroupsApi);
  private readonly notifier = inject(Notifier);
  protected readonly auth = inject(AuthStore);
  protected readonly context = inject(GroupContext);
  protected readonly group = this.context.group;
  protected readonly manages = this.context.manages;

  protected readonly members = new Paged<Member>(
    () => `${this.api.url}/${this.context.id()}/members`,
    50,
  );
  protected readonly saving = signal<number | null>(null);

  constructor() {
    inject(Realtime).watchGroup(this.context.id, { members: () => this.members.reload() });
  }

  protected async toggle(member: Member, change: MatSlideToggleChange): Promise<void> {
    this.saving.set(member.id);
    try {
      await firstValueFrom(this.api.setActive(this.context.id()!, member.id, change.checked));
      this.notifier.show(change.checked ? 'groups.activated' : 'groups.deactivated', {
        name: member.user.firstName,
      });
      this.members.reload();
    } catch (failure) {
      change.source.checked = member.isActive;
      this.notifier.error(failure);
    } finally {
      this.saving.set(null);
    }
  }
}
