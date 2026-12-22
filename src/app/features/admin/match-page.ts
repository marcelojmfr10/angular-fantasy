import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { Match } from '../../core/api/models';
import { DateFormats } from '../../core/i18n/date-formats';
import { LoadState } from '../../shared/list/load-state';
import { AdminApi } from './admin-api';
import { MatchForm } from './match-form';
import { MatchResult } from './match-result';
import { RemoveSection } from './remove-section';

@Component({
  selector: 'app-match-page',
  imports: [LoadState, MatchForm, MatchResult, RemoveSection, RouterLink, TranslocoDirective],
  template: `
    <ng-container *transloco="let t; prefix: 'admin'">
      @if (match(); as current) {
        <p>
          <a class="link" [routerLink]="['/admin/tournaments', current.tournamentId]">
            {{ t('backTo', { name: current.tournament.name }) }}
          </a>
        </p>
        <div>
          <h1>{{ current.local.name }} – {{ current.visitor.name }}</h1>
          <p class="hint">{{ dates.day(current.date) }}, {{ dates.time(current.date) }}</p>
        </div>
        <app-match-result [match]="current" (saved)="resource.set($event)" />
        <section aria-labelledby="details-title">
          <h2 id="details-title">{{ t('details') }}</h2>
          <app-match-form
            [tournamentId]="current.tournamentId"
            [match]="current"
            (saved)="resource.set($event)"
          />
        </section>
        <app-remove-section
          action="admin.removeMatch"
          hint="admin.removeMatchHint"
          inUse="admin.matchInUse"
          [name]="current.local.name + ' – ' + current.visitor.name"
          [url]="api.matches + '/' + current.id"
          (removed)="leave(current)"
        />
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
      gap: 2rem;
      max-width: 46rem;
    }
    h1 {
      overflow-wrap: anywhere;
    }
    section {
      display: grid;
      gap: 1rem;
    }
  `,
})
export class MatchPage {
  protected readonly api = inject(AdminApi);
  protected readonly dates = inject(DateFormats);
  private readonly router = inject(Router);
  readonly id = input.required<string>();
  protected readonly resource = httpResource<Match>(() => `${this.api.matches}/${this.id()}`);
  protected readonly match = computed(() =>
    this.resource.hasValue() ? this.resource.value() : undefined,
  );

  protected leave({ tournamentId }: Match): Promise<boolean> {
    return this.router.navigate(['/admin/tournaments', tournamentId], { replaceUrl: true });
  }
}
