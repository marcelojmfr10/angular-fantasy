import { WritableSignal } from '@angular/core';
import {
  FieldTree,
  FormSubmitOptions,
  maxLength,
  required,
  SchemaPath,
  validate,
} from '@angular/forms/signals';

/** Misma regla que la API (`PASSWORD_PATTERN`). */
export const PASSWORD_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

/**
 * Solo la forma básica: `email()` de Angular rechaza letras con tilde o ñ, que la API acepta. La
 * API tiene la última palabra.
 */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Texto obligatorio: solo espacios cuenta como vacío, porque la API los recorta. */
export function requiredText(path: SchemaPath<string>, max: number): void {
  required(path);
  validate(path, ({ value }) => (value() && !value().trim() ? { kind: 'required' } : null));
  maxLength(path, max);
}

export function emailAddress(path: SchemaPath<string>): void {
  required(path);
  validate(path, ({ value }) =>
    value() === '' || EMAIL_PATTERN.test(value().trim()) ? null : { kind: 'email' },
  );
  maxLength(path, 256);
}

export function strongPassword(path: SchemaPath<string>): void {
  required(path);
  maxLength(path, 128);
  validate(path, ({ value }) =>
    value() === '' || PASSWORD_PATTERN.test(value()) ? null : { kind: 'password' },
  );
}

/**
 * Envío común: limpia el error anterior, ejecuta y guarda el fallo en `error` para
 * `<app-form-error>`. Si hay campos inválidos, lleva el foco al primero.
 */
export function submission<T>(
  error: WritableSignal<unknown>,
  run: () => Promise<unknown>,
): FormSubmitOptions<T, unknown> {
  return {
    action: async () => {
      error.set(null);
      try {
        await run();
      } catch (failure) {
        error.set(failure);
      }
      return undefined;
    },
    onInvalid: (field: FieldTree<unknown>) =>
      field().errorSummary()[0]?.fieldTree().focusBoundControl(),
  };
}
