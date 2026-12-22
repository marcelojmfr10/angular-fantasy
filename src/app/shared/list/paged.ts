import { httpResource } from '@angular/common/http';
import { computed, effect, linkedSignal, signal } from '@angular/core';
import { Page } from '../../core/api/models';

/**
 * Lista paginada de la API con búsqueda. Crear en un contexto de inyección. Mientras llega otra
 * página se conserva la anterior, para que la lista no parpadee.
 */
export class Paged<T> {
  readonly filter = signal('');
  readonly page = linkedSignal<unknown, number>({
    source: () => [this.url(), this.filter()],
    computation: () => 1,
  });
  private readonly resource = httpResource<Page<T>>(() => {
    const url = this.url();
    if (!url) return undefined;
    const filter = this.filter().trim();
    return {
      url,
      params: { page: this.page(), limit: this.limit, ...(filter ? { filter } : {}) },
    };
  });
  private readonly shown = linkedSignal<
    { url: string | undefined; current: Page<T> | undefined },
    { url: string | undefined; current: Page<T> | undefined }
  >({
    source: () => ({
      url: this.url(),
      current: this.resource.hasValue() ? this.resource.value() : undefined,
    }),
    computation: (next, previous) =>
      !previous || next.current || previous.value.url !== next.url ? next : previous.value,
  });

  readonly items = computed(() => this.shown().current?.data ?? []);
  readonly meta = computed(() => this.shown().current?.meta);
  readonly loading = this.resource.isLoading;
  readonly error = this.resource.error;

  constructor(
    private readonly url: () => string | undefined,
    private readonly limit = 20,
  ) {
    // Al borrar lo último de la última página, retroceder.
    effect(() => {
      const meta = this.meta();
      if (meta && meta.page > 1 && meta.page > meta.pages) this.page.set(Math.max(1, meta.pages));
    });
  }

  reload(): void {
    this.resource.reload();
  }
}
