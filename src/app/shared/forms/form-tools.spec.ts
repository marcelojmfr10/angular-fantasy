import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { form, SchemaPath, submit } from '@angular/forms/signals';
import { emailAddress, requiredText, strongPassword, submission } from './form-tools';

function kinds(rule: (path: SchemaPath<string>) => void, text: string): string[] {
  return TestBed.runInInjectionContext(() => {
    const field = form(signal({ text }), (path) => rule(path.text)).text;
    return field()
      .errors()
      .map((error) => error.kind);
  });
}

describe('validation rules', () => {
  it.each([
    ['', ['required']],
    ['   ', ['required']],
    ['Ana', []],
    ['a'.repeat(51), ['maxLength']],
  ])('requiredText(%j)', (text, expected) => {
    expect(kinds((path) => requiredText(path, 50), text)).toEqual(expected);
  });

  it.each([
    ['', ['required']],
    ['Secreta#2026', []],
    ['secreta#2026', ['password']],
    ['Secreta2026', ['password']],
    ['Se#2', ['password']],
  ])('strongPassword(%j)', (text, expected) => {
    expect(kinds(strongPassword, text)).toEqual(expected);
  });

  it('emailAddress', () => {
    expect(kinds(emailAddress, 'ana')).toEqual(['email']);
    expect(kinds(emailAddress, 'ana@example')).toEqual(['email']);
    expect(kinds(emailAddress, ' ana@example.com ')).toEqual([]);
    expect(kinds(emailAddress, 'iván.muñoz@example.com')).toEqual([]);
  });
});

describe('submission', () => {
  function build(text: string, run: () => Promise<unknown>) {
    const error = signal<unknown>('previous');
    const tree = TestBed.runInInjectionContext(() =>
      form(signal({ text }), (path) => requiredText(path.text, 5), {
        submission: submission<{ text: string }>(error, run),
      }),
    );
    return { error, tree };
  }

  it('keeps the API failure and clears it on the next attempt', async () => {
    const failure = new Error('api');
    const run = vi.fn().mockRejectedValueOnce(failure).mockResolvedValueOnce(undefined);
    const { error, tree } = build('ok', run);
    await submit(tree);
    expect(error()).toBe(failure);
    await submit(tree);
    expect(error()).toBeNull();
  });

  it('does not send invalid data', async () => {
    const run = vi.fn();
    await submit(build('', run).tree);
    expect(run).not.toHaveBeenCalled();
  });
});
