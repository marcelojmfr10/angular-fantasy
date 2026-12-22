import { httpResource } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, input, output, signal } from '@angular/core';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { Page } from '../../core/api/models';

/** Busca en una lista de la API y emite lo elegido; el campo queda listo para otra búsqueda. */
@Component({
  selector: 'app-finder',
  imports: [MatAutocompleteModule, MatFormFieldModule, MatInput],
  template: `
    <mat-form-field appearance="outline" subscriptSizing="dynamic">
      <mat-label>{{ label() }}</mat-label>
      <input
        #field
        matInput
        autocomplete="off"
        maxlength="100"
        [matAutocomplete]="options"
        (input)="search(field.value)"
      />
      <mat-hint>{{ hint() }}</mat-hint>
      <mat-autocomplete
        #options
        [displayWith]="blank"
        (optionSelected)="pick($event.option.value); field.value = ''"
      >
        @for (item of found(); track item.id) {
          <mat-option [value]="item">{{ describe()(item) }}</mat-option>
        }
      </mat-autocomplete>
    </mat-form-field>
  `,
  styles: `
    :host {
      display: block;
    }
    mat-form-field {
      width: 100%;
      max-width: 28rem;
    }
  `,
})
export class Finder<T extends { id: number | string }> {
  readonly label = input.required<string>();
  readonly hint = input('');
  readonly url = input.required<string>();
  readonly describe = input.required<(item: T) => string>();
  readonly picked = output<T>();

  private readonly filter = signal('');
  private readonly results = httpResource<Page<T>>(() =>
    this.filter() ? { url: this.url(), params: { filter: this.filter(), limit: 10 } } : undefined,
  );
  protected readonly found = computed(() =>
    this.results.hasValue() ? this.results.value().data : [],
  );
  protected readonly blank = () => '';
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected search(text: string): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.filter.set(text.trim()), 300);
  }

  protected pick(item: T): void {
    this.filter.set('');
    this.picked.emit(item);
  }
}
