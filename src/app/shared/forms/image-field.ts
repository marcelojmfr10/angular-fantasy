import { Component, computed, effect, input, model, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { TranslocoDirective } from '@jsverse/transloco';
import { Emblem } from '../emblem';

/** Mismos límites que la API. */
const MAX_BYTES = 2 * 1024 * 1024;
const TYPES = ['image/jpeg', 'image/png', 'image/webp'];

export function imageProblem(file: Pick<File, 'type' | 'size'>): string | null {
  if (!TYPES.includes(file.type)) return 'image.wrongType';
  return file.size > MAX_BYTES ? 'errors.tooLarge' : null;
}

/** Imagen opcional con vista previa. */
@Component({
  selector: 'app-image-field',
  imports: [Emblem, MatButton, TranslocoDirective],
  template: `
    <ng-container *transloco="let t">
      <app-emblem [name]="name() || '?'" [url]="preview() ?? currentUrl()" />
      <div>
        <button matButton="outlined" type="button" (click)="picker.click()">
          {{ t(file() || currentUrl() ? 'image.change' : 'image.choose') }}
        </button>
        <input
          #picker
          hidden
          type="file"
          [accept]="accept"
          [attr.aria-label]="t('image.choose')"
          (change)="pick(picker)"
        />
        @if (problem(); as key) {
          <p class="problem" role="alert">{{ t(key) }}</p>
        } @else {
          <p class="hint">{{ file()?.name ?? t('image.hint') }}</p>
        }
      </div>
    </ng-container>
  `,
  styles: `
    :host {
      display: flex;
      align-items: center;
      gap: 1rem;
      --emblem-size: 5rem;
    }
    p {
      margin-top: 0.25rem;
      overflow-wrap: anywhere;
      font-size: 0.875rem;
    }
    .problem {
      color: var(--mat-sys-error);
    }
  `,
})
export class ImageField {
  readonly name = input('');
  readonly currentUrl = input<string | null>(null);
  readonly file = model<File | null>(null);

  protected readonly accept = TYPES.join(',');
  protected readonly problem = signal<string | null>(null);
  protected readonly preview = computed(() => {
    const file = this.file();
    return file ? URL.createObjectURL(file) : null;
  });

  constructor() {
    effect((onCleanup) => {
      const url = this.preview();
      if (url) onCleanup(() => URL.revokeObjectURL(url));
    });
  }

  protected pick(picker: HTMLInputElement): void {
    const file = picker.files?.[0];
    picker.value = '';
    if (!file) return;
    const problem = imageProblem(file);
    this.problem.set(problem);
    if (!problem) this.file.set(file);
  }
}
