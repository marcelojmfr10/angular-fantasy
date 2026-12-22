import { HttpResourceRef } from '@angular/common/http';
import { effect } from '@angular/core';

/**
 * Recarga que no se pierde: durante la primera carga `reload()` no hace nada, así que se repite al
 * terminar. Crear en un contexto de inyección.
 */
export function reloader(resource: HttpResourceRef<unknown>): () => void {
  let again = false;
  effect(() => {
    if (resource.isLoading() || !again) return;
    again = false;
    resource.reload();
  });
  return () => {
    if (!resource.reload() && resource.isLoading()) again = true;
  };
}
