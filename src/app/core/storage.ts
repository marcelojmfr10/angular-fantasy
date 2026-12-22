/** `localStorage` puede fallar (modo privado, bloqueado por el navegador): nunca rompe la app. */
export const STORAGE_KEYS = {
  session: 'fantasy.session',
  theme: 'fantasy.theme',
  language: 'fantasy.language',
  invite: 'fantasy.invite',
} as const;

export function readStorage(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string | null): void {
  try {
    if (value === null) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(key, value);
    }
  } catch {
    // Sin almacenamiento, la preferencia dura lo que dura la pestaña.
  }
}
