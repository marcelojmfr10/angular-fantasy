import { Component, effect, inject, input, numberAttribute } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { Emblem } from '../../shared/emblem';
import { LoadState } from '../../shared/list/load-state';
import { TournamentContext } from './tournament-context';

@Component({
  selector: 'app-tournament-page',
  imports: [
    Emblem,
    LoadState,
    MatButton,
    MatTabsModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    TranslocoDirective,
  ],
  providers: [TournamentContext],
  template: `
    <div class="tabbed" *transloco="let t; prefix: 'admin'">
      <p>
        <a class="link" routerLink="/admin/tournaments">{{ t('backToTournaments') }}</a>
      </p>
      @if (context.tournament(); as current) {
        <div class="page-head">
          <app-emblem [name]="current.name" [url]="current.imageUrl" />
          <h1>{{ current.name }}</h1>
          <a matButton="outlined" [routerLink]="['/admin/tournaments', current.id, 'edit']">
            {{ t('editTournament') }}
          </a>
        </div>
        @if (!current.isActive) {
          <p class="notice">{{ t('inactiveNotice') }}</p>
        }
        <nav
          mat-tab-nav-bar
          mat-stretch-tabs="false"
          [tabPanel]="panel"
          [attr.aria-label]="t('tournamentSections')"
        >
          @for (tab of ['matches', 'teams']; track tab) {
            <a
              mat-tab-link
              routerLinkActive
              #active="routerLinkActive"
              [routerLink]="['/admin/tournaments', current.id, tab]"
              [active]="active.isActive"
              >{{ t(tab) }}</a
            >
          }
        </nav>
        <mat-tab-nav-panel #panel>
          <router-outlet />
        </mat-tab-nav-panel>
      } @else {
        <app-load-state
          [loading]="context.resource.isLoading()"
          [error]="context.resource.error()"
          (retry)="context.resource.reload()"
        />
      }
    </div>
  `,
  styles: `
    h1 {
      overflow-wrap: anywhere;
    }
    .page-head {
      margin-bottom: 0;
    }
  `,
})
export class TournamentPage {
  protected readonly context = inject(TournamentContext);
  readonly id = input.required({ transform: numberAttribute });

  constructor() {
    effect(() => this.context.id.set(this.id()));
  }
}
