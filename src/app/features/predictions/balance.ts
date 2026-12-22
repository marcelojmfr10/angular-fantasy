import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { BalancePage, Prediction } from '../../core/api/models';
import { DateFormats } from '../../core/i18n/date-formats';
import { Realtime } from '../../core/realtime/realtime';
import { Fixture } from '../../shared/fixture';
import { List } from '../../shared/list/list';
import { Paged } from '../../shared/list/paged';
import { Scoreboard } from '../../shared/scoreboard';
import { GroupContext } from '../groups/group-context';
import { PredictionsApi } from './predictions-api';

/** Partidos con resultado: lo pronosticado y los puntos ganados, del más reciente al más antiguo. */
@Component({
  selector: 'app-balance',
  imports: [Fixture, List, RouterLink, Scoreboard, TranslocoDirective],
  template: `
    <ng-container *transloco="let t; prefix: 'predictions'">
      @if (results.items().length) {
        <p class="total">{{ t('total', { points: results.response()?.totalPoints ?? 0 }) }}</p>
      }
      <app-list [list]="results" [searchLabel]="t('searchTeam')">
        <p empty>{{ t('noResults') }}</p>
        <ul class="rows">
          @for (item of latest(); track item.id) {
            <li class="result">
              <div class="line">
                <time [attr.datetime]="item.match.date">{{ dates.day(item.match.date) }}</time>
                <strong [class.hit]="item.points">
                  {{ t('earned', { points: item.points ?? 0 }) }}
                </strong>
              </div>
              <app-fixture [local]="item.match.local" [visitor]="item.match.visitor">
                <app-scoreboard
                  [localName]="item.match.local.name"
                  [visitorName]="item.match.visitor.name"
                  [local]="item.match.goalsLocal"
                  [visitor]="item.match.goalsVisitor"
                />
              </app-fixture>
              <div class="line">
                <span class="hint">
                  @if (item.goalsLocal !== null) {
                    {{ t('yourScore', { local: item.goalsLocal, visitor: item.goalsVisitor }) }}
                  } @else {
                    {{ t('youDidNot') }}
                  }
                </span>
                <a class="link" [routerLink]="['/groups', item.groupId, 'matches', item.matchId]">
                  {{ t('seeOthers') }}
                </a>
              </div>
            </li>
          }
        </ul>
      </app-list>
    </ng-container>
  `,
  styles: `
    .total {
      margin-bottom: 1rem;
      font-size: 1.25rem;
      font-weight: 650;
    }
    .result {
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
    .hit {
      color: var(--mat-sys-primary);
    }
  `,
})
export class Balance {
  private readonly api = inject(PredictionsApi);
  private readonly context = inject(GroupContext);
  protected readonly dates = inject(DateFormats);
  /** La API ordena del más antiguo al más reciente: se abre por la última página. */
  protected readonly results = new Paged<Prediction, BalancePage>(
    () => {
      const id = this.context.id();
      return id ? this.api.balance(id) : undefined;
    },
    200,
    true,
  );
  protected readonly latest = computed(() => [...this.results.items()].reverse());

  constructor() {
    inject(Realtime).watchGroup(this.context.id, { match: () => this.results.reload() });
  }
}
