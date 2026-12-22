import { Component, input, output } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatProgressBar } from '@angular/material/progress-bar';
import { TranslocoDirective } from '@jsverse/transloco';
import { FormError } from '../forms/form-error';

/** Carga y error con reintento de cualquier consulta. */
@Component({
  selector: 'app-load-state',
  imports: [FormError, MatButton, MatProgressBar, TranslocoDirective],
  template: `
    <ng-container *transloco="let t; prefix: 'common'">
      @if (loading()) {
        <mat-progress-bar mode="indeterminate" [attr.aria-label]="t('loading')" />
      } @else if (error()) {
        <app-form-error [error]="error()" />
        <button matButton="outlined" type="button" (click)="retry.emit()">{{ t('retry') }}</button>
      }
    </ng-container>
  `,
  styles: `
    :host {
      display: grid;
      justify-items: start;
      gap: 0.75rem;
    }
    /* En reposo no ocupa lugar en la lista. */
    :host:not(:has(*)) {
      display: none;
    }
  `,
})
export class LoadState {
  readonly loading = input.required<boolean>();
  readonly error = input<unknown>(undefined);
  readonly retry = output();
}
