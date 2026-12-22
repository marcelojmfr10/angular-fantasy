import { Component, input } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { TranslocoDirective } from '@jsverse/transloco';
import { FieldError } from './field-error';

@Component({
  selector: 'app-text-field',
  imports: [FieldError, FormField, MatFormFieldModule, MatInput, TranslocoDirective],
  template: `
    <mat-form-field appearance="outline" *transloco="let t">
      <mat-label>{{ t('fields.' + label()) }}</mat-label>
      <input matInput [type]="type()" [attr.autocomplete]="autocomplete()" [formField]="field()" />
      @if (optional()) {
        <mat-hint>{{ t('common.optional') }}</mat-hint>
      }
      <mat-error><app-field-error [field]="field()" /></mat-error>
    </mat-form-field>
  `,
  styles: `
    mat-form-field {
      width: 100%;
    }
  `,
})
export class TextField {
  readonly field = input.required<FieldTree<string>>();
  /** Clave dentro de `fields`. */
  readonly label = input.required<string>();
  readonly type = input<'text' | 'email' | 'tel'>('text');
  readonly autocomplete = input<string>('off');
  readonly optional = input(false);
}
