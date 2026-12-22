import { HttpErrorResponse, HttpResourceRef } from '@angular/common/http';
import { signal } from '@angular/core';
import { keepLatest } from './keep-latest';

function setup() {
  const key = signal(1);
  const value = signal<string | undefined>('a');
  const error = signal<unknown>(undefined);
  const resource = { value, error, hasValue: () => !error() && value() !== undefined };
  const latest = keepLatest(key, resource as unknown as HttpResourceRef<string | undefined>);
  expect(latest()).toBe('a');
  return { key, value, error, latest };
}

describe('keepLatest', () => {
  it('survives a failed reload', () => {
    const { error, latest } = setup();
    error.set(new HttpErrorResponse({ status: 0 }));
    expect(latest()).toBe('a');
  });

  it('forgets what no longer exists', () => {
    const { error, latest } = setup();
    error.set(new HttpErrorResponse({ status: 404 }));
    expect(latest()).toBeUndefined();
  });

  it('never shows the value of another key', () => {
    const { key, value, latest } = setup();
    key.set(2);
    value.set(undefined);
    expect(latest()).toBeUndefined();
  });
});
