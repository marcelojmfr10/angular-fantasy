import { Component, computed, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { Match } from '../../core/api/models';
import { DateFormats } from '../../core/i18n/date-formats';
import { Fixture } from '../../shared/fixture';
import { List } from '../../shared/list/list';
import { Paged } from '../../shared/list/paged';
import { Scoreboard } from '../../shared/scoreboard';
import { AdminApi } from './admin-api';
import { TournamentContext } from './tournament-context';

/** La API ordena: primero los que esperan resultado, por fecha. */
@Component({
  selector: 'app-tournament-matches',
  imports: [Fixture, List, MatButton, RouterLink, Scoreboard, TranslocoDirective],
  template: `
    <ng-container *transloco="let t; prefix: 'admin'">
      <div class="page-head">
        <h2>{{ t('matches') }}</h2>
        @if (hasTeams()) {
          <a
            matButton="filled"
            [routerLink]="['/admin/tournaments', context.id(), 'matches', 'new']"
            >{{ t('newMatch') }}</a
          >
        }
      </div>
      @if (!hasTeams()) {
        <p>
          {{ t('needTeams') }}
          <a class="link" [routerLink]="['/admin/tournaments', context.id(), 'teams']">{{
            t('enrollTeams')
          }}</a>
        </p>
      }
      <app-list [list]="matches" [searchLabel]="t('searchTeam')">
        @if (hasTeams()) {
          <p empty>{{ t('noMatches') }}</p>
        }
        <ul class="rows">
          @for (match of matches.items(); track match.id) {
            <li class="match">
              <div class="line">
                <time [attr.datetime]="match.date">
                  {{ dates.day(match.date) }}, {{ dates.time(match.date) }}
                </time>
                <a class="link" [routerLink]="['/admin/matches', match.id]">
                  {{ t(match.isClosed ? 'editMatch' : 'setResult') }}
                  <span class="visually-hidden">
                    ({{ match.local.name }}, {{ match.visitor.name }})
                  </span>
                </a>
              </div>
              <app-fixture [local]="match.local" [visitor]="match.visitor">
                <app-scoreboard
                  [localName]="match.local.name"
                  [visitorName]="match.visitor.name"
                  [local]="match.goalsLocal"
                  [visitor]="match.goalsVisitor"
                />
              </app-fixture>
            </li>
          }
        </ul>
      </app-list>
    </ng-container>
  `,
  styles: `
    .match {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 0.5rem;
      padding-block: 1rem;
    }
    .line {
      display: flex;
      flex-wrap: wrap;
      justify-content: space-between;
      gap: 0.25rem 1rem;
    }
  `,
})
export class TournamentMatches {
  private readonly api = inject(AdminApi);
  protected readonly context = inject(TournamentContext);
  protected readonly dates = inject(DateFormats);
  protected readonly matches = new Paged<Match>(() => {
    const id = this.context.id();
    return id ? `${this.api.tournaments}/${id}/matches` : undefined;
  }, 50);
  protected readonly hasTeams = computed(
    () => (this.context.tournament()?._count.tournamentTeams ?? 0) >= 2,
  );
}
