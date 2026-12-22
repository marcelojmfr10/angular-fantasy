import { httpResource } from '@angular/common/http';
import { Component, inject, input, numberAttribute } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { Match, MemberPrediction } from '../../core/api/models';
import { AuthStore } from '../../core/auth/auth-store';
import { DateFormats } from '../../core/i18n/date-formats';
import { Realtime } from '../../core/realtime/realtime';
import { Avatar } from '../../shared/avatar';
import { Fixture } from '../../shared/fixture';
import { keepLatest } from '../../shared/keep-latest';
import { List } from '../../shared/list/list';
import { LoadState } from '../../shared/list/load-state';
import { Paged } from '../../shared/list/paged';
import { reloader } from '../../shared/reloader';
import { Scoreboard } from '../../shared/scoreboard';
import { PredictionsApi } from './predictions-api';

/** Lo que pronosticó cada miembro. La API lo muestra cuando ya nadie puede cambiarlo. */
@Component({
  selector: 'app-match-predictions',
  imports: [Avatar, Fixture, List, LoadState, RouterLink, Scoreboard, TranslocoDirective],
  template: `
    <ng-container *transloco="let t; prefix: 'predictions'">
      <p>
        <a class="link" [routerLink]="['/groups', id()]">{{ t('backToGroup') }}</a>
      </p>
      <h1>{{ t('everyone') }}</h1>
      @if (match(); as current) {
        <p class="hint">{{ dates.day(current.date) }}, {{ dates.time(current.date) }}</p>
        <app-fixture [local]="current.local" [visitor]="current.visitor">
          <app-scoreboard
            [localName]="current.local.name"
            [visitorName]="current.visitor.name"
            [local]="current.goalsLocal"
            [visitor]="current.goalsVisitor"
          />
        </app-fixture>
        <app-list [list]="predictions" [searchLabel]="t('searchPerson')">
          <ul class="rows">
            @for (item of predictions.items(); track item.id) {
              <li class="row">
                <app-avatar [person]="item.user" />
                <span class="row-text">
                  <span [class.me]="item.user.id === auth.user()?.id">
                    {{ item.user.firstName }} {{ item.user.lastName }}
                  </span>
                  @if (item.points !== null) {
                    <span class="hint" [class.hit]="item.points">
                      {{ t('earned', { points: item.points }) }}
                    </span>
                  }
                </span>
                @if (item.goalsLocal !== null) {
                  <strong class="score">{{ item.goalsLocal }} : {{ item.goalsVisitor }}</strong>
                } @else {
                  <span class="hint">{{ t('none') }}</span>
                }
              </li>
            }
          </ul>
        </app-list>
      } @else {
        <app-load-state
          [loading]="resource.isLoading()"
          [error]="resource.error()"
          (retry)="resource.reload()"
        />
      }
    </ng-container>
  `,
  styles: `
    :host {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 1rem;
      max-width: 46rem;
    }
    .me {
      font-weight: 650;
    }
    .score {
      font-size: 1.375rem;
      font-stretch: 70%;
      font-variant-numeric: tabular-nums;
      white-space: nowrap;
    }
    .hit {
      color: var(--mat-sys-primary);
      font-weight: 600;
    }
  `,
})
export class MatchPredictions {
  private readonly api = inject(PredictionsApi);
  protected readonly auth = inject(AuthStore);
  protected readonly dates = inject(DateFormats);
  readonly id = input.required({ transform: numberAttribute });
  readonly matchId = input.required({ transform: numberAttribute });

  protected readonly resource = httpResource<Match>(() => this.api.match(this.matchId()));
  protected readonly match = keepLatest(this.matchId, this.resource);
  protected readonly predictions = new Paged<MemberPrediction>(
    () => this.api.ofMatch(this.id(), this.matchId()),
    50,
  );

  constructor() {
    const reloadMatch = reloader(this.resource);
    inject(Realtime).watchGroup(this.id, {
      match: () => {
        reloadMatch();
        this.predictions.reload();
      },
    });
  }
}
