import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { EnrolledTeam, Team } from '../../core/api/models';
import { confirm } from '../../shared/confirm-dialog';
import { Emblem } from '../../shared/emblem';
import { Finder } from '../../shared/forms/finder';
import { List } from '../../shared/list/list';
import { Paged } from '../../shared/list/paged';
import { Notifier } from '../../shared/notifier';
import { AdminApi } from './admin-api';
import { TournamentContext } from './tournament-context';

@Component({
  selector: 'app-tournament-teams',
  imports: [Emblem, Finder, List, MatButton, TranslocoDirective],
  template: `
    <ng-container *transloco="let t; prefix: 'admin'">
      <div class="page-head">
        <h2>{{ t('teams') }}</h2>
      </div>
      <app-finder
        [label]="t('enroll')"
        [hint]="t('enrollHint')"
        [url]="api.teams"
        [describe]="describe"
        (picked)="enroll($event)"
      />
      <app-list [list]="teams" [searchLabel]="t('searchTeam')">
        <p empty>{{ t('noEnrolled') }}</p>
        <ul class="rows">
          @for (item of teams.items(); track item.id) {
            <li class="row">
              <app-emblem [name]="item.team.name" [url]="item.team.imageUrl" />
              <span class="row-text">
                <strong>{{ item.team.name }}</strong>
                <span class="hint">{{ item.team.country.name }}</span>
              </span>
              <button
                matButton
                type="button"
                [attr.aria-label]="t('withdrawTeam', { name: item.team.name })"
                (click)="withdraw(item)"
              >
                {{ t('withdraw') }}
              </button>
            </li>
          }
        </ul>
      </app-list>
    </ng-container>
  `,
  styles: `
    app-finder {
      margin-bottom: 1rem;
    }
  `,
})
export class TournamentTeams {
  protected readonly api = inject(AdminApi);
  private readonly context = inject(TournamentContext);
  private readonly dialog = inject(MatDialog);
  private readonly notifier = inject(Notifier);
  private readonly transloco = inject(TranslocoService);
  protected readonly teams = new Paged<EnrolledTeam>(() => {
    const id = this.context.id();
    return id ? `${this.api.tournaments}/${id}/teams` : undefined;
  }, 50);
  protected readonly describe = (team: Team) => `${team.name} (${team.country.name})`;

  protected async enroll({ id, name }: Team): Promise<void> {
    try {
      await firstValueFrom(this.api.enroll(this.context.id()!, id));
      this.changed('admin.enrolled', name);
    } catch (failure) {
      this.notifier.error(failure, { ERR003: 'admin.alreadyEnrolled' });
    }
  }

  protected async withdraw({ team: { id, name } }: EnrolledTeam): Promise<void> {
    const t = (key: string) => this.transloco.translate(`admin.${key}`, { name });
    const accepted = await confirm(this.dialog, {
      title: t('withdrawTitle'),
      text: t('withdrawText'),
      action: t('withdraw'),
    });
    if (!accepted) return;
    try {
      await firstValueFrom(this.api.withdraw(this.context.id()!, id));
      this.changed('admin.withdrawn', name);
    } catch (failure) {
      this.notifier.error(failure);
    }
  }

  private changed(key: string, name: string): void {
    this.notifier.show(key, { name });
    this.teams.reload();
    this.context.resource.reload();
  }
}
