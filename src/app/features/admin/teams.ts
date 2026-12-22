import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { Team } from '../../core/api/models';
import { Emblem } from '../../shared/emblem';
import { List } from '../../shared/list/list';
import { Paged } from '../../shared/list/paged';
import { AdminApi } from './admin-api';

@Component({
  selector: 'app-teams',
  imports: [Emblem, List, MatButton, RouterLink, TranslocoDirective],
  template: `
    <ng-container *transloco="let t; prefix: 'admin'">
      <div class="page-head">
        <h2>{{ t('teams') }}</h2>
        <a matButton="filled" routerLink="/admin/teams/new">{{ t('newTeam') }}</a>
      </div>
      <app-list [list]="teams" [searchLabel]="t('searchTeam')">
        <p empty>{{ t('noTeams') }}</p>
        <ul class="rows">
          @for (team of teams.items(); track team.id) {
            <li>
              <a class="row" [routerLink]="['/admin/teams', team.id]">
                <app-emblem [name]="team.name" [url]="team.imageUrl" />
                <span class="row-text">
                  <strong>{{ team.name }}</strong>
                  <span class="hint">{{ team.country.name }}</span>
                </span>
              </a>
            </li>
          }
        </ul>
      </app-list>
    </ng-container>
  `,
})
export class Teams {
  private readonly api = inject(AdminApi);
  protected readonly teams = new Paged<Team>(() => this.api.teams);
}
