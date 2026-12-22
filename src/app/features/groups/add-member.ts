import { Component, inject, input, output } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../../core/api/api-url';
import { User } from '../../core/api/models';
import { Finder } from '../../shared/forms/finder';
import { Notifier } from '../../shared/notifier';
import { GroupsApi } from './groups-api';

/** Agregar a alguien sin código. Solo para ADMIN: la API no deja a otros buscar usuarios. */
@Component({
  selector: 'app-add-member',
  imports: [Finder, TranslocoDirective],
  template: `
    <app-finder
      *transloco="let t; prefix: 'groups'"
      [label]="t('addMember')"
      [hint]="t('addMemberHint')"
      [url]="users"
      [describe]="describe"
      (picked)="add($event)"
    />
  `,
})
export class AddMember {
  private readonly api = inject(GroupsApi);
  private readonly notifier = inject(Notifier);
  protected readonly users = `${inject(API_URL)}/users`;
  readonly groupId = input.required<number>();
  readonly added = output();
  protected readonly describe = (user: User) =>
    `${user.firstName} ${user.lastName} (${user.email})`;

  protected async add(user: User): Promise<void> {
    try {
      await firstValueFrom(this.api.addMember(this.groupId(), user.id));
      this.notifier.show('groups.memberAdded', { name: user.firstName });
      this.added.emit();
    } catch (failure) {
      this.notifier.error(failure);
    }
  }
}
