import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { form, FormRoot } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { Country } from '../../core/api/models';
import { FormError } from '../../shared/forms/form-error';
import { requiredText, submission } from '../../shared/forms/form-tools';
import { TextField } from '../../shared/forms/text-field';
import { LoadState } from '../../shared/list/load-state';
import { Notifier } from '../../shared/notifier';
import { AdminApi } from './admin-api';
import { RemoveSection } from './remove-section';

/** Crear (sin `id`) o editar un país. */
@Component({
  selector: 'app-country-form',
  imports: [
    FormError,
    FormRoot,
    LoadState,
    MatButton,
    RemoveSection,
    RouterLink,
    TextField,
    TranslocoDirective,
  ],
  template: `
    <div class="form-page" *transloco="let t">
      <h1>{{ t(id() ? 'admin.editCountry' : 'admin.newCountry') }}</h1>
      @if (!id() || country()) {
        <form [formRoot]="form">
          <app-text-field label="name" [field]="form.name" />
          <app-form-error [error]="error()" [messages]="{ ERR003: 'admin.countryExists' }" />
          <div class="actions">
            <button matButton="filled" type="submit" [disabled]="form().submitting()">
              {{ t(id() ? 'common.save' : 'admin.newCountry') }}
            </button>
            <a matButton routerLink="/admin/countries">{{ t('common.cancel') }}</a>
          </div>
        </form>
      } @else {
        <app-load-state
          [loading]="resource.isLoading()"
          [error]="resource.error()"
          (retry)="resource.reload()"
        />
      }
      @if (country(); as current) {
        <app-remove-section
          action="admin.removeCountry"
          hint="admin.removeCountryHint"
          [name]="current.name"
          [url]="api.countries + '/' + current.id"
          (removed)="close()"
        />
      }
    </div>
  `,
})
export class CountryForm {
  protected readonly api = inject(AdminApi);
  private readonly notifier = inject(Notifier);
  private readonly router = inject(Router);
  readonly id = input<string>();

  protected readonly resource = httpResource<Country>(() =>
    this.id() ? `${this.api.countries}/${this.id()}` : undefined,
  );
  protected readonly country = computed(() =>
    this.resource.hasValue() ? this.resource.value() : undefined,
  );
  protected readonly error = signal<unknown>(null);
  private readonly model = linkedSignal(() => ({ name: this.country()?.name ?? '' }));
  protected readonly form = form(this.model, (path) => requiredText(path.name, 100), {
    submission: submission(this.error, async () => {
      await firstValueFrom(this.api.saveCountry(this.id(), this.model().name));
      this.notifier.show('common.saved');
      await this.close();
    }),
  });

  protected close(): Promise<boolean> {
    return this.router.navigateByUrl('/admin/countries', { replaceUrl: true });
  }
}
