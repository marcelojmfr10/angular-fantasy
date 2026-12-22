import { httpResource } from '@angular/common/http';
import { computed, effect, linkedSignal, signal } from '@angular/core';
import { Page } from '../../core/api/models';
import { reloader } from '../reloader';

/**
 * Lista paginada de la API con búsqueda. Crear en un contexto de inyección. Mientras llega otra
 * página se conserva la anterior, para que la lista no parpadee.
 */
export class Paged<T, P extends Page<T> = Page<T>> {
  readonly filter = signal('');
  readonly page = linkedSignal<unknown, number>({
    source: () => [this.url(), this.filter()],
    computation: () => 1,
  });
  private readonly resource = httpResource<P>(() => {
    const url = this.url();
    if (!url) return undefined;
    const filter = this.filter().trim();
    return {
      url,
      params: { page: this.page(), limit: this.limit, ...(filter ? { filter } : {}) },
    };
  });
  private readonly shown = linkedSignal<
    { url: string | undefined; current: P | undefined },
    { url: string | undefined; current: P | undefined }
  >({
    source: () => ({
      url: this.url(),
      current: this.resource.hasValue() ? this.resource.value() : undefined,
    }),
    computation: (next, previous) =>
      !previous || next.current || previous.value.url !== next.url ? next : previous.value,
  });

  readonly response = computed(() => this.shown().current);
  readonly items = computed(() => this.shown().current?.data ?? []);
  readonly meta = computed(() => this.shown().current?.meta);
  /** Una recarga con filas a la vista es silenciosa. */
  readonly loading = computed(
    () =>
      this.resource.isLoading() && (this.resource.status() === 'loading' || !this.shown().current),
  );
  readonly error = this.resource.error;

  readonly reload = reloader(this.resource);

  constructor(
    private readonly url: () => string | undefined,
    private readonly limit = 20,
    startAtEnd = false,
  ) {
    // Cada lista o búsqueda nueva empieza por el final.
    let placed = '';
    effect(() => {
      const meta = this.meta();
      const key = `${this.url()} ${this.filter()}`;
      if (!startAtEnd || !meta || this.resource.isLoading() || placed === key) return;
      placed = key;
      if (meta.pages > 1) this.page.set(meta.pages);
    });
    // Al borrar lo último de la última página, retroceder.
    effect(() => {
      const meta = this.meta();
      if (meta && meta.page > 1 && meta.page > meta.pages) this.page.set(Math.max(1, meta.pages));
    });
  }

  /** Cambia una fila con lo que devolvió la API al guardar, sin volver a pedir la lista. */
  replace(matches: (item: T) => boolean, item: T): void {
    this.shown.update(({ url, current }) => ({
      url,
      current: current && {
        ...current,
        data: current.data.map((old) => (matches(old) ? item : old)),
      },
    }));
    // Una recarga en curso pudo leer el valor anterior.
    if (this.resource.isLoading()) this.reload();
  }
}
