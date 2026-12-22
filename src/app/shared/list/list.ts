import { Component, computed, DestroyRef, inject, input, linkedSignal } from '@angular/core';
import { MatIconButton } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { TranslocoDirective } from '@jsverse/transloco';
import { mdiChevronLeft, mdiChevronRight, mdiMagnify } from '@mdi/js';
import { Icon } from '../icon';
import { LoadState } from './load-state';
import { Paged } from './paged';

/** Con menos filas se encuentra antes mirando que buscando. */
const SEARCH_FROM = 10;

/**
 * Marco de una lista paginada: búsqueda (solo si hace falta), carga, error, vacío y páginas. Las
 * filas van como contenido, dentro de un `<ul class="rows">`.
 */
@Component({
  selector: 'app-list',
  imports: [Icon, LoadState, MatFormFieldModule, MatIconButton, MatInput, TranslocoDirective],
  templateUrl: './list.html',
  styleUrl: './list.scss',
})
export class List {
  readonly list = input.required<Paged<unknown>>();
  readonly searchLabel = input.required<string>();

  protected readonly mdiMagnify = mdiMagnify;
  protected readonly mdiChevronLeft = mdiChevronLeft;
  protected readonly mdiChevronRight = mdiChevronRight;
  /** Una vez visible, se queda: quitar el campo mientras se escribe perdería el foco. */
  protected readonly searchable = linkedSignal<boolean, boolean>({
    source: () => this.list().filter() !== '' || (this.list().meta()?.total ?? 0) > SEARCH_FROM,
    computation: (now, previous) => now || (previous?.value ?? false),
  });
  protected readonly empty = computed(
    () => !this.list().loading() && !this.list().error() && this.list().meta()?.total === 0,
  );
  protected readonly range = computed(() => {
    const meta = this.list().meta();
    if (!meta || meta.pages < 2) return null;
    const from = (meta.page - 1) * meta.limit + 1;
    return { from, to: Math.min(meta.total, from + meta.limit - 1), total: meta.total };
  });

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  protected search(text: string): void {
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.list().filter.set(text.trim()), 300);
  }
}
