import { Component, computed, input } from '@angular/core';
import { FieldTree } from '@angular/forms/signals';
import { TranslocoPipe } from '@jsverse/transloco';

/** Texto del primer error de un campo. Usar dentro de `<mat-error>`. */
@Component({
  selector: 'app-field-error',
  imports: [TranslocoPipe],
  template: `
    @if (error(); as e) {
      {{ 'validation.' + e.kind | transloco: { max: e.max } }}
    }
  `,
})
export class FieldError {
  readonly field = input.required<FieldTree<string> | FieldTree<number | null>>();
  protected readonly error = computed(() => {
    const error = this.field()().errors()[0] as { kind: string; maxLength?: number } | undefined;
    return error && { kind: error.kind, max: error.maxLength };
  });
}
