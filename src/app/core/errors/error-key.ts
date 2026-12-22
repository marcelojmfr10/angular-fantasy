import { HttpErrorResponse } from '@angular/common/http';

const DOMAIN_CODE = /^ERR0(0[1-9]|1\d|2[0-2])$/;
const STATUS_KEYS: Record<number, string> = {
  0: 'errors.network',
  400: 'errors.invalid',
  401: 'errors.session',
  403: 'errors.forbidden',
  404: 'errors.ERR001',
  413: 'errors.tooLarge',
  429: 'errors.tooMany',
  503: 'errors.unavailable',
};

/** Código `ERRxxx` de una respuesta de la API, si trae uno. */
export function errorCode(error: unknown): string | null {
  if (!(error instanceof HttpErrorResponse)) return null;
  const code: unknown = (error.error as { code?: unknown } | null)?.code;
  return typeof code === 'string' ? code : null;
}

/** Clave de traducción para cualquier error. */
export function errorKey(error: unknown): string {
  const code = errorCode(error);
  if (code && DOMAIN_CODE.test(code)) return `errors.${code}`;
  if (error instanceof HttpErrorResponse) {
    return STATUS_KEYS[error.status] ?? 'errors.unexpected';
  }
  return 'errors.unexpected';
}
