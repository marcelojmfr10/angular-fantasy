import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { Tournament } from '../../core/api/models';
import { FieldError } from '../../shared/forms/field-error';
import { FormError } from '../../shared/forms/form-error';
import { requiredText, submission } from '../../shared/forms/form-tools';
import { ImageField } from '../../shared/forms/image-field';
import { TextField } from '../../shared/forms/text-field';
import { LoadState } from '../../shared/list/load-state';
import { Notifier } from '../../shared/notifier';
import { AdminApi } from './admin-api';
import { RemoveSection } from './remove-section';

/** Crear (sin `id`) o editar un torneo. */
@Component({
  selector: 'app-tournament-form',
  imports: [
    FieldError,
    FormError,
    FormField,
    FormRoot,
    ImageField,
    LoadState,
    MatButton,
    MatFormFieldModule,
    MatInput,
    MatSlideToggle,
    RemoveSection,
    RouterLink,
    TextField,
    TranslocoDirective,
  ],
  template: `
    <div class="form-page" *transloco="let t">
      <h1>{{ t(id() ? 'admin.editTournament' : 'admin.newTournament') }}</h1>
      @if (!id() || tournament()) {
        <form [formRoot]="form">
          <app-text-field label="name" [field]="form.name" />
          <mat-form-field appearance="outline">
            <mat-label>{{ t('fields.notes') }}</mat-label>
            <textarea matInput rows="3" [formField]="form.remarks"></textarea>
            <mat-error><app-field-error [field]="form.remarks" /></mat-error>
          </mat-form-field>
          <app-image-field
            [name]="model().name"
            [currentUrl]="tournament()?.imageUrl ?? null"
            [(file)]="image"
          />
          <div>
            <mat-slide-toggle [formField]="form.isActive">{{
              t('admin.isActive')
            }}</mat-slide-toggle>
            <p class="hint">{{ t('admin.isActiveHint') }}</p>
          </div>
          <app-form-error [error]="error()" [messages]="{ ERR003: 'admin.tournamentExists' }" />
          <div class="actions">
            <button matButton="filled" type="submit" [disabled]="form().submitting()">
              {{ t(id() ? 'common.save' : 'admin.newTournament') }}
            </button>
            <a matButton [routerLink]="id() ? ['/admin/tournaments', id()] : '/admin/tournaments'">
              {{ t('common.cancel') }}
            </a>
          </div>
        </form>
      } @else {
        <app-load-state
          [loading]="resource.isLoading()"
          [error]="resource.error()"
          (retry)="resource.reload()"
        />
      }
      @if (tournament(); as current) {
        <app-remove-section
          action="admin.removeTournament"
          hint="admin.removeTournamentHint"
          inUse="admin.tournamentInUse"
          [name]="current.name"
          [url]="api.tournaments + '/' + current.id"
          (removed)="router.navigateByUrl('/admin/tournaments', { replaceUrl: true })"
        />
      }
    </div>
  `,
})
export class TournamentForm {
  protected readonly api = inject(AdminApi);
  protected readonly router = inject(Router);
  private readonly notifier = inject(Notifier);
  readonly id = input<string>();

  protected readonly resource = httpResource<Tournament>(() =>
    this.id() ? `${this.api.tournaments}/${this.id()}` : undefined,
  );
  protected readonly tournament = computed(() =>
    this.resource.hasValue() ? this.resource.value() : undefined,
  );
  protected readonly error = signal<unknown>(null);
  protected readonly image = signal<File | null>(null);
  protected readonly model = linkedSignal(() => ({
    name: this.tournament()?.name ?? '',
    remarks: this.tournament()?.remarks ?? '',
    isActive: this.tournament()?.isActive ?? true,
  }));
  protected readonly form = form(
    this.model,
    (path) => {
      requiredText(path.name, 100);
      maxLength(path.remarks, 2000);
    },
    {
      submission: submission(this.error, async () => {
        const saved = await firstValueFrom(
          this.api.saveTournament(this.id(), this.model(), this.image()),
        );
        this.notifier.show('common.saved');
        // Un torneo nuevo sigue con sus equipos: sin ellos no hay partidos.
        await this.router.navigate(
          ['/admin/tournaments', saved.id, this.id() ? 'matches' : 'teams'],
          { replaceUrl: true },
        );
      }),
    },
  );
}
