import en from '../../../i18n/en.json';
import es from '../../../i18n/es.json';
import { initialLanguage } from './language-store';

function flatten(value: object, prefix = ''): Record<string, string> {
  return Object.entries(value).reduce<Record<string, string>>(
    (all, [key, child]) => ({
      ...all,
      ...(typeof child === 'string'
        ? { [prefix + key]: child }
        : flatten(child as object, `${prefix}${key}.`)),
    }),
    {},
  );
}

const params = (text: string) => (text.match(/{{\s*\w+\s*}}/g) ?? []).sort();

describe('translations', () => {
  const spanish = flatten(es);
  const english = flatten(en);

  it('have the same keys in both languages', () => {
    expect(Object.keys(english).sort()).toEqual(Object.keys(spanish).sort());
  });

  it('have no empty texts and use the same parameters', () => {
    for (const [key, text] of Object.entries(spanish)) {
      expect(text.trim(), key).not.toBe('');
      expect(english[key].trim(), key).not.toBe('');
      expect(params(english[key]), key).toEqual(params(text));
    }
  });

  it('cover every domain error of the API', () => {
    for (let i = 1; i <= 22; i++) {
      expect(spanish).toHaveProperty([`errors.ERR${String(i).padStart(3, '0')}`]);
    }
  });
});

describe('initialLanguage', () => {
  it('uses the saved language first', () => {
    expect(initialLanguage('en', ['es-GT'])).toBe('en');
  });
  it('uses the first supported browser language', () => {
    expect(initialLanguage(null, ['fr-FR', 'en-US', 'es'])).toBe('en');
    expect(initialLanguage('xx', ['ES-gt'])).toBe('es');
  });
  it('falls back to Spanish', () => {
    expect(initialLanguage(null, ['fr'])).toBe('es');
  });
});
