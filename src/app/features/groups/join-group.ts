import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { Group } from '../../core/api/models';
import { errorCode } from '../../core/errors/error-key';
import { Emblem } from '../../shared/emblem';
import { FormError } from '../../shared/forms/form-error';
import { LoadState } from '../../shared/list/load-state';
import { Notifier } from '../../shared/notifier';
import { GroupsApi } from './groups-api';

export const cleanCode = (text: string | undefined): string =>
  (text ?? '')
    .replace(/[^a-z0-9]/gi, '')
    .toUpperCase()
    .slice(0, 6);

/** Unirse con un código escrito o con el enlace de invitación (`?code=`). */
@Component({
  selector: 'app-join-group',
  imports: [
    Emblem,
    FormError,
    LoadState,
    MatButton,
    MatFormFieldModule,
    MatInput,
    RouterLink,
    TranslocoDirective,
  ],
  template: `
    <div class="form-page" *transloco="let t">
      <h1>{{ t('groups.join') }}</h1>
      <mat-form-field appearance="outline">
        <mat-label>{{ t('fields.code') }}</mat-label>
        <input
          #field
          matInput
          class="code"
          autocomplete="off"
          autocapitalize="characters"
          spellcheck="false"
          [value]="typed()"
          (input)="type(field)"
        />
        <mat-hint>{{ t('groups.codeHint') }}</mat-hint>
      </mat-form-field>

      @if (group(); as found) {
        <section class="found" [attr.aria-label]="found.name">
          <div class="who">
            <app-emblem [name]="found.name" [url]="found.imageUrl" />
            <div>
              <h2>{{ found.name }}</h2>
              <p class="hint">{{ found.tournament.name }}</p>
            </div>
          </div>
          <p>
            {{ t('groups.runBy', { name: found.admin.firstName + ' ' + found.admin.lastName }) }}
          </p>
          @if (found.remarks) {
            <p class="remarks">{{ found.remarks }}</p>
          }
          @if (alreadyIn()) {
            <p role="alert">{{ t('groups.alreadyIn') }}</p>
            <a matButton="filled" [routerLink]="['/groups', found.id]">{{ t('groups.view') }}</a>
          } @else {
            <p class="hint">{{ t('groups.joinHint') }}</p>
            <app-form-error [error]="error()" />
            <button matButton="filled" type="button" [disabled]="busy()" (click)="join(found)">
              {{ t('groups.joinAction') }}
            </button>
          }
        </section>
      } @else if (validCode()) {
        <app-load-state
          [loading]="preview.isLoading()"
          [error]="preview.error()"
          (retry)="preview.reload()"
        />
      }
    </div>
  `,
  styles: `
    .code {
      font-weight: 650;
      letter-spacing: 0.2em;
    }
    .who {
      display: flex;
      align-items: center;
      gap: 1rem;
      --emblem-size: 4rem;
    }
    .found {
      justify-items: start;
    }
  `,
})
export class JoinGroup {
  private readonly api = inject(GroupsApi);
  private readonly router = inject(Router);
  private readonly notifier = inject(Notifier);

  /** `?code=` del enlace. */
  readonly code = input<string | undefined, string | undefined>(undefined, {
    transform: cleanCode,
  });
  protected readonly typed = linkedSignal(() => this.code() ?? '');
  protected readonly validCode = computed(() => (this.typed().length === 6 ? this.typed() : null));
  protected readonly preview = httpResource<Group>(() =>
    this.validCode() ? `${this.api.url}/by-code/${this.validCode()}` : undefined,
  );
  protected readonly group = computed(() =>
    this.preview.hasValue() ? this.preview.value() : undefined,
  );
  protected readonly error = linkedSignal<string | null, unknown>({
    source: this.validCode,
    computation: () => null,
  });
  protected readonly alreadyIn = computed(() => errorCode(this.error()) === 'ERR003');
  protected readonly busy = signal(false);

  protected type(field: HTMLInputElement): void {
    const code = cleanCode(field.value);
    field.value = code;
    this.typed.set(code);
  }

  protected async join(group: Group): Promise<void> {
    this.busy.set(true);
    this.error.set(null);
    try {
      await firstValueFrom(this.api.join(this.validCode()!));
      this.notifier.show('groups.joined', { name: group.name });
      await this.router.navigate(['/groups', group.id], { replaceUrl: true });
    } catch (failure) {
      this.error.set(failure);
    } finally {
      this.busy.set(false);
    }
  }
}
