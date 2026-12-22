import { Component, inject } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { User } from '../../core/api/models';
import { Avatar } from '../../shared/avatar';
import { List } from '../../shared/list/list';
import { Paged } from '../../shared/list/paged';
import { AdminApi } from './admin-api';

/** Solo consulta: la API no permite cambiar a otros usuarios. */
@Component({
  selector: 'app-users',
  imports: [Avatar, List, TranslocoDirective],
  template: `
    <ng-container *transloco="let t; prefix: 'admin'">
      <div class="page-head">
        <h2>{{ t('users') }}</h2>
      </div>
      <app-list [list]="users" [searchLabel]="t('searchUser')">
        <ul class="rows">
          @for (user of users.items(); track user.id) {
            <li class="row">
              <app-avatar [person]="user" />
              <span class="row-text">
                <strong>{{ user.firstName }} {{ user.lastName }}</strong>
                <span class="hint">{{ user.email }}</span>
                @if (user.phone) {
                  <span class="hint">{{ user.phone }}</span>
                }
              </span>
              @if (user.role === 'ADMIN') {
                <span class="hint">{{ t('administrator') }}</span>
              }
            </li>
          }
        </ul>
      </app-list>
    </ng-container>
  `,
})
export class Users {
  private readonly api = inject(AdminApi);
  protected readonly users = new Paged<User>(() => this.api.users);
}
