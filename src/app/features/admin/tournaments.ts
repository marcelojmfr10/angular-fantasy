import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { Tournament } from '../../core/api/models';
import { Emblem } from '../../shared/emblem';
import { List } from '../../shared/list/list';
import { Paged } from '../../shared/list/paged';
import { AdminApi } from './admin-api';

@Component({
  selector: 'app-tournaments',
  imports: [Emblem, List, MatButton, RouterLink, TranslocoDirective],
  template: `
    <ng-container *transloco="let t; prefix: 'admin'">
      <div class="page-head">
        <h2>{{ t('tournaments') }}</h2>
        <a matButton="filled" routerLink="/admin/tournaments/new">{{ t('newTournament') }}</a>
      </div>
      <app-list [list]="tournaments" [searchLabel]="t('searchTournament')">
        <p empty>{{ t('noTournaments') }}</p>
        <ul class="rows">
          @for (tournament of tournaments.items(); track tournament.id) {
            <li>
              <a class="row" [routerLink]="['/admin/tournaments', tournament.id]">
                <app-emblem [name]="tournament.name" [url]="tournament.imageUrl" />
                <span class="row-text">
                  <strong>{{ tournament.name }}</strong>
                  <span class="hint">{{
                    t('counts', {
                      teams: tournament._count.tournamentTeams,
                      matches: tournament._count.matches,
                      groups: tournament._count.groups,
                    })
                  }}</span>
                </span>
                @if (!tournament.isActive) {
                  <span class="hint">{{ t('inactive') }}</span>
                }
              </a>
            </li>
          }
        </ul>
      </app-list>
    </ng-container>
  `,
})
export class Tournaments {
  private readonly api = inject(AdminApi);
  protected readonly tournaments = new Paged<Tournament>(() => this.api.tournaments);
}
