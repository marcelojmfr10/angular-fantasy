import { Component, input, signal } from '@angular/core';
import { FieldTree, FormField } from '@angular/forms/signals';
import { MatIconButton } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { TranslocoDirective } from '@jsverse/transloco';
import { mdiEye, mdiEyeOff } from '@mdi/js';
import { Icon } from '../icon';
import { FieldError } from './field-error';

@Component({
  selector: 'app-password-field',
  imports: [
    FieldError,
    FormField,
    Icon,
    MatFormFieldModule,
    MatIconButton,
    MatInput,
    TranslocoDirective,
  ],
  template: `
    <mat-form-field appearance="outline" *transloco="let t; prefix: 'fields'">
      <mat-label>{{ t(label()) }}</mat-label>
      <input
        matInput
        [type]="visible() ? 'text' : 'password'"
        [autocomplete]="isNew() ? 'new-password' : 'current-password'"
        [formField]="field()"
      />
      <button
        matIconButton
        matSuffix
        type="button"
        [attr.aria-label]="t('showPassword')"
        [attr.aria-pressed]="visible()"
        (click)="visible.set(!visible())"
      >
        <app-icon [path]="visible() ? mdiEyeOff : mdiEye" />
      </button>
      @if (isNew()) {
        <mat-hint>{{ t('passwordHint') }}</mat-hint>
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
export class PasswordField {
  readonly field = input.required<FieldTree<string>>();
  readonly label = input('password');
  /** Contraseña nueva: muestra las reglas y ayuda al gestor de contraseñas. */
  readonly isNew = input(false);
  protected readonly visible = signal(false);
  protected readonly mdiEye = mdiEye;
  protected readonly mdiEyeOff = mdiEyeOff;
}
