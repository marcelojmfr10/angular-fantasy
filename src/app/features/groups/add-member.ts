import { httpResource } from '@angular/common/http';
import { Component, computed, DestroyRef, inject, input, output, signal } from '@angular/core';
import { MatAutocompleteModule } from '@angular/material/autocomplete';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { TranslocoDirective } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../../core/api/api-url';
import { Page, User } from '../../core/api/models';
import { Notifier } from '../../shared/notifier';
import { GroupsApi } from './groups-api';

/** Agregar a alguien sin código. Solo para ADMIN: la API no deja a otros buscar usuarios. */
@Component({
  selector: 'app-add-member',
  imports: [MatAutocompleteModule, MatFormFieldModule, MatInput, TranslocoDirective],
  template: `
    <mat-form-field
      appearance="outline"
      subscriptSizing="dynamic"
      *transloco="let t; prefix: 'groups'"
    >
      <mat-label>{{ t('addMember') }}</mat-label>
      <input
        #field
        matInput
        autocomplete="off"
        maxlength="100"
        [matAutocomplete]="options"
        (input)="search(field.value)"
      />
      <mat-hint>{{ t('addMemberHint') }}</mat-hint>
      <mat-autocomplete
        #options
        [displayWith]="blank"
        (optionSelected)="add($event.option.value); field.value = ''"
      >
        @for (user of found(); track user.id) {
          <mat-option [value]="user">
            {{ user.firstName }} {{ user.lastName }} ({{ user.email }})
          </mat-option>
        }
      </mat-autocomplete>
    </mat-form-field>
  `,
  styles: `
    mat-form-field {
      width: 100%;
      max-width: 28rem;
    }
  `,
})
export class AddMember {
  private readonly api = inject(GroupsApi);
  private readonly apiUrl = inject(API_URL);
  private readonly notifier = inject(Notifier);
  readonly groupId = input.required<number>();
  readonly added = output();

  private readonly filter = signal('');
  private readonly users = httpResource<Page<User>>(() =>
    this.filter()
      ? { url: `${this.apiUrl}/users`, params: { filter: this.filter(), limit: 10 } }
      : undefined,
  );
  protected readonly found = computed(() => (this.users.hasValue() ? this.users.value().data : []));
  protected readonly blank = () => '';
  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected search(text: string): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.filter.set(text.trim()), 300);
  }

  protected async add(user: User): Promise<void> {
    this.filter.set('');
    try {
      await firstValueFrom(this.api.addMember(this.groupId(), user.id));
      this.notifier.show('groups.memberAdded', { name: user.firstName });
      this.added.emit();
    } catch (failure) {
      this.notifier.error(failure);
    }
  }
}
