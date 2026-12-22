import { HttpErrorResponse, HttpResourceRef } from '@angular/common/http';
import { linkedSignal, Signal } from '@angular/core';

/**
 * Último valor bueno de una consulta. Si falla una recarga en segundo plano, la pantalla (y lo que
 * el usuario esté escribiendo) sigue ahí. Un 404 o un cambio de `key` sí lo quitan.
 */
export function keepLatest<T>(
  key: () => unknown,
  resource: HttpResourceRef<T | undefined>,
): Signal<T | undefined> {
  return linkedSignal<{ key: unknown; value: T | undefined; gone: boolean }, T | undefined>({
    source: () => {
      const error: unknown = resource.error();
      return {
        key: key(),
        value: resource.hasValue() ? resource.value() : undefined,
        gone: error instanceof HttpErrorResponse && error.status === 404,
      };
    },
    computation: (next, previous) =>
      next.value !== undefined || next.gone || !previous || previous.source.key !== next.key
        ? next.value
        : previous.value,
  }).asReadonly();
}
