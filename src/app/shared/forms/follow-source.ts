import { linkedSignal, WritableSignal } from '@angular/core';

/**
 * Modelo de formulario que sigue a sus datos: si cambian (otra sección guardó, llegó una versión
 * más nueva), actualiza los campos sin tocar y conserva los que el usuario ya editó.
 */
export function followSource<T extends object>(source: () => T): WritableSignal<T> {
  return linkedSignal<T, T>({
    source,
    computation: (next, previous) => {
      if (!previous) return next;
      const merged = { ...next };
      for (const field of Object.keys(next) as (keyof T)[]) {
        if (previous.value[field] !== previous.source[field]) merged[field] = previous.value[field];
      }
      return merged;
    },
  });
}
