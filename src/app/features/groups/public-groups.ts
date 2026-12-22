import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { Group } from '../../core/api/models';
import { Emblem } from '../../shared/emblem';
import { List } from '../../shared/list/list';
import { Paged } from '../../shared/list/paged';
import { GroupsApi } from './groups-api';

/** Grupos activos para visitantes: llevan a sus posiciones. */
@Component({
  selector: 'app-public-groups',
  imports: [Emblem, List, RouterLink, TranslocoDirective],
  template: `
    <section *transloco="let t; prefix: 'groups'" aria-labelledby="public-title">
      <h2 id="public-title">{{ t('public') }}</h2>
      <app-list [list]="groups" [searchLabel]="t('search')">
        <p empty>{{ t('noPublic') }}</p>
        <ul class="rows">
          @for (group of groups.items(); track group.id) {
            <li>
              <a class="row" [routerLink]="['/groups', group.id]">
                <app-emblem [name]="group.name" [url]="group.imageUrl" />
                <span class="row-text">
                  <strong>{{ group.name }}</strong>
                  <span class="hint">{{ group.tournament.name }}</span>
                </span>
                <span class="hint">{{ t('members', { count: group._count.members }) }}</span>
              </a>
            </li>
          }
        </ul>
      </app-list>
    </section>
  `,
  styles: `
    section {
      display: grid;
      gap: 0.75rem;
    }
  `,
})
export class PublicGroups {
  private readonly api = inject(GroupsApi);
  protected readonly groups = new Paged<Group>(() => `${this.api.url}/public`, 10);
}
