import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, output, signal } from '@angular/core';
import { form, FormField, FormRoot, required, validate } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { Match, TeamSummary } from '../../core/api/models';
import { FieldError } from '../../shared/forms/field-error';
import { followSource } from '../../shared/forms/follow-source';
import { FormError } from '../../shared/forms/form-error';
import { submission } from '../../shared/forms/form-tools';
import { Notifier } from '../../shared/notifier';
import { AdminApi } from './admin-api';
import { matchChanges, toLocalInput } from './match-dates';

/** Crear un partido o, con `match`, cambiar su fecha y equipos. */
@Component({
  selector: 'app-match-form',
  imports: [
    FieldError,
    FormError,
    FormField,
    FormRoot,
    MatButton,
    MatFormFieldModule,
    MatInput,
    MatOption,
    MatSelect,
    RouterLink,
    TranslocoDirective,
  ],
  template: `
    <div class="form-page" *transloco="let t">
      @if (!match()) {
        <h1>{{ t('admin.newMatch') }}</h1>
      }
      <form [formRoot]="form">
        <mat-form-field appearance="outline">
          <mat-label>{{ t('fields.date') }}</mat-label>
          <input matInput type="datetime-local" [formField]="form.date" />
          <mat-hint>{{ t('admin.dateHint') }}</mat-hint>
          <mat-error><app-field-error [field]="form.date" /></mat-error>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ t('fields.local') }}</mat-label>
          <mat-select [formField]="form.localId">
            @for (team of teams(); track team.id) {
              <mat-option [value]="team.id">{{ team.name }}</mat-option>
            }
          </mat-select>
          <mat-error><app-field-error [field]="form.localId" /></mat-error>
        </mat-form-field>
        <mat-form-field appearance="outline">
          <mat-label>{{ t('fields.visitor') }}</mat-label>
          <mat-select [formField]="form.visitorId">
            @for (team of teams(); track team.id) {
              <mat-option [value]="team.id">{{ team.name }}</mat-option>
            }
          </mat-select>
          <mat-error><app-field-error [field]="form.visitorId" /></mat-error>
        </mat-form-field>
        <app-form-error [error]="options.error() ?? error()" />
        <div class="actions">
          <button
            [matButton]="match() ? 'outlined' : 'filled'"
            type="submit"
            [disabled]="form().submitting()"
          >
            {{ t(match() ? 'common.save' : 'admin.newMatch') }}
          </button>
          @if (!match()) {
            <a matButton [routerLink]="['/admin/tournaments', tournamentId()]">
              {{ t('common.cancel') }}
            </a>
          }
        </div>
      </form>
    </div>
  `,
  styles: `
    /* Material oculta el botón del calendario. */
    input.mat-mdc-input-element::-webkit-calendar-picker-indicator {
      display: block;
      cursor: pointer;
    }
  `,
})
export class MatchForm {
  private readonly api = inject(AdminApi);
  private readonly notifier = inject(Notifier);
  private readonly router = inject(Router);
  readonly tournamentId = input.required<string | number>();
  readonly match = input<Match>();
  readonly saved = output<Match>();

  protected readonly options = httpResource<TeamSummary[]>(
    () => `${this.api.tournaments}/${this.tournamentId()}/teams/options`,
  );
  /** Los equipos actuales siguen en la lista aunque ya no estén inscritos. */
  protected readonly teams = computed(() => {
    const match = this.match();
    const teams = this.options.hasValue() ? this.options.value() : [];
    const missing = match
      ? [match.local, match.visitor].filter(({ id }) => !teams.some((team) => team.id === id))
      : [];
    return [...missing, ...teams];
  });
  protected readonly error = signal<unknown>(null);
  private readonly model = followSource(() => {
    const match = this.match();
    return {
      date: match ? toLocalInput(match.date) : '',
      localId: match?.localId ?? (null as number | null),
      visitorId: match?.visitorId ?? (null as number | null),
    };
  });
  protected readonly form = form(
    this.model,
    (path) => {
      required(path.date);
      required(path.localId);
      required(path.visitorId);
      validate(path.visitorId, ({ value, valueOf }) =>
        value() !== null && value() === valueOf(path.localId) ? { kind: 'sameTeam' } : null,
      );
    },
    {
      submission: submission(this.error, async () => {
        const match = this.match();
        const changes = matchChanges(match, this.model());
        if (match) {
          this.saved.emit(await firstValueFrom(this.api.updateMatch(match.id, changes)));
          this.notifier.show('common.saved');
          return;
        }
        await firstValueFrom(this.api.createMatch(Number(this.tournamentId()), changes));
        this.notifier.show('admin.matchCreated');
        await this.router.navigate(['/admin/tournaments', this.tournamentId(), 'matches'], {
          replaceUrl: true,
        });
      }),
    },
  );
}
