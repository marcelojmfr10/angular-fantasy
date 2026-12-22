import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { form, FormRoot, required } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { Team } from '../../core/api/models';
import { CountryField } from '../../shared/forms/country-field';
import { FormError } from '../../shared/forms/form-error';
import { requiredText, submission } from '../../shared/forms/form-tools';
import { ImageField } from '../../shared/forms/image-field';
import { TextField } from '../../shared/forms/text-field';
import { LoadState } from '../../shared/list/load-state';
import { Notifier } from '../../shared/notifier';
import { AdminApi } from './admin-api';
import { RemoveSection } from './remove-section';

/** Crear (sin `id`) o editar un equipo. */
@Component({
  selector: 'app-team-form',
  imports: [
    CountryField,
    FormError,
    FormRoot,
    ImageField,
    LoadState,
    MatButton,
    RemoveSection,
    RouterLink,
    TextField,
    TranslocoDirective,
  ],
  template: `
    <div class="form-page" *transloco="let t">
      <h1>{{ t(id() ? 'admin.editTeam' : 'admin.newTeam') }}</h1>
      @if (!id() || team()) {
        <form [formRoot]="form">
          <app-text-field label="name" [field]="form.name" />
          <app-country-field [field]="form.countryId" />
          <app-image-field
            [name]="model().name"
            [currentUrl]="team()?.imageUrl ?? null"
            [(file)]="image"
          />
          <app-form-error [error]="error()" [messages]="{ ERR003: 'admin.teamExists' }" />
          <div class="actions">
            <button matButton="filled" type="submit" [disabled]="form().submitting()">
              {{ t(id() ? 'common.save' : 'admin.newTeam') }}
            </button>
            <a matButton routerLink="/admin/teams">{{ t('common.cancel') }}</a>
          </div>
        </form>
      } @else {
        <app-load-state
          [loading]="resource.isLoading()"
          [error]="resource.error()"
          (retry)="resource.reload()"
        />
      }
      @if (team(); as current) {
        <app-remove-section
          action="admin.removeTeam"
          hint="admin.removeTeamHint"
          [name]="current.name"
          [url]="api.teams + '/' + current.id"
          (removed)="close()"
        />
      }
    </div>
  `,
})
export class TeamForm {
  protected readonly api = inject(AdminApi);
  private readonly notifier = inject(Notifier);
  private readonly router = inject(Router);
  readonly id = input<string>();

  protected readonly resource = httpResource<Team>(() =>
    this.id() ? `${this.api.teams}/${this.id()}` : undefined,
  );
  protected readonly team = computed(() =>
    this.resource.hasValue() ? this.resource.value() : undefined,
  );
  protected readonly error = signal<unknown>(null);
  protected readonly image = signal<File | null>(null);
  protected readonly model = linkedSignal(() => ({
    name: this.team()?.name ?? '',
    countryId: this.team()?.countryId ?? (null as number | null),
  }));
  protected readonly form = form(
    this.model,
    (path) => {
      requiredText(path.name, 100);
      required(path.countryId);
    },
    {
      submission: submission(this.error, async () => {
        const { name, countryId } = this.model();
        const changes = { name, countryId: countryId! };
        await firstValueFrom(this.api.saveTeam(this.id(), changes, this.image()));
        this.notifier.show('common.saved');
        await this.close();
      }),
    },
  );

  protected close(): Promise<boolean> {
    return this.router.navigateByUrl('/admin/teams', { replaceUrl: true });
  }
}
