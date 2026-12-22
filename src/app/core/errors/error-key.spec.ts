import { HttpErrorResponse } from '@angular/common/http';
import { errorKey } from './error-key';

const response = (status: number, error: unknown = null) =>
  new HttpErrorResponse({ status, error });

describe('errorKey', () => {
  it('prefers the domain code over the status', () => {
    expect(errorKey(response(401, { code: 'ERR006' }))).toBe('errors.ERR006');
    expect(errorKey(response(403, { code: 'ERR022' }))).toBe('errors.ERR022');
  });

  it('ignores unknown codes and uses the status', () => {
    expect(errorKey(response(400, { code: 'ERR999' }))).toBe('errors.invalid');
  });

  it.each([
    [0, 'errors.network'],
    [413, 'errors.tooLarge'],
    [429, 'errors.tooMany'],
    [503, 'errors.unavailable'],
    [500, 'errors.unexpected'],
  ])('maps status %i', (status, key) => {
    expect(errorKey(response(status))).toBe(key);
  });

  it('handles errors that are not HTTP responses', () => {
    expect(errorKey(new Error('boom'))).toBe('errors.unexpected');
  });
});
