import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { Group } from '../../core/api/models';
import { Realtime } from '../../core/realtime/realtime';
import { Emblem } from '../../shared/emblem';
import { List } from '../../shared/list/list';
import { Paged } from '../../shared/list/paged';
import { GroupsApi } from './groups-api';

@Component({
  selector: 'app-my-groups',
  imports: [Emblem, List, MatButton, RouterLink, TranslocoDirective],
  template: `
    <ng-container *transloco="let t; prefix: 'groups'">
      <div class="page-head">
        <h1>{{ t('mine') }}</h1>
        <a matButton="outlined" routerLink="/groups/join">{{ t('join') }}</a>
        <a matButton="filled" routerLink="/groups/new">{{ t('create') }}</a>
      </div>
      <app-list [list]="groups" [searchLabel]="t('search')">
        <p empty>{{ t('none') }}</p>
        <ul class="rows">
          @for (group of groups.items(); track group.id) {
            <li>
              <a class="row" [routerLink]="['/groups', group.id]">
                <app-emblem [name]="group.name" [url]="group.imageUrl" />
                <span class="row-text">
                  <strong>{{ group.name }}</strong>
                  <span class="hint">{{ group.tournament.name }}</span>
                </span>
                <span class="hint">
                  {{ group.isActive ? t('members', { count: group._count.members }) : t('closed') }}
                </span>
              </a>
            </li>
          }
        </ul>
      </app-list>
    </ng-container>
  `,
})
export class MyGroups {
  private readonly api = inject(GroupsApi);
  protected readonly groups = new Paged<Group>(() => this.api.url);

  constructor() {
    inject(Realtime).watchMyGroups(() => this.groups.reload());
  }
}
