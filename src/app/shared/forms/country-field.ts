import { httpResource } from '@angular/common/http';
import { Component, inject, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatOption, MatSelect } from '@angular/material/select';
import { TranslocoDirective } from '@jsverse/transloco';
import { API_URL } from '../../core/api/api-url';
import { Country } from '../../core/api/models';
import { FieldError } from './field-error';
import { FormError } from './form-error';

@Component({
  selector: 'app-country-field',
  imports: [
    FieldError,
    FormError,
    FormField,
    MatButton,
    MatFormFieldModule,
    MatOption,
    MatSelect,
    TranslocoDirective,
  ],
  template: `
    <ng-container *transloco="let t">
      @if (countries.error(); as failure) {
        <app-form-error [error]="failure" />
        <button matButton type="button" (click)="countries.reload()">
          {{ t('common.retry') }}
        </button>
      } @else {
        <mat-form-field appearance="outline">
          <mat-label>{{ t('fields.country') }}</mat-label>
          <mat-select [formField]="field()">
            @for (country of countries.value(); track country.id) {
              <mat-option [value]="country.id">{{ country.name }}</mat-option>
            }
          </mat-select>
          <mat-error><app-field-error [field]="field()" /></mat-error>
        </mat-form-field>
      }
    </ng-container>
  `,
  styles: `
    mat-form-field {
      width: 100%;
    }
  `,
})
export class CountryField {
  private readonly url = inject(API_URL);
  readonly field = input.required<FieldTree<number | null>>();
  protected readonly countries = httpResource<Country[]>(() => `${this.url}/countries/options`, {
    defaultValue: [],
  });
}
