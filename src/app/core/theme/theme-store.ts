import { DOCUMENT, inject, Service, signal } from '@angular/core';
import { readStorage, STORAGE_KEYS, writeStorage } from '../storage';

export const THEME_MODES = ['system', 'light', 'dark'] as const;
export type ThemeMode = (typeof THEME_MODES)[number];

const isMode = (value: string | null): value is ThemeMode =>
  THEME_MODES.includes(value as ThemeMode);

/**
 * Tema elegido. `public/preferences-init.js` aplica el mismo atributo antes del primer pintado;
 * los colores salen de `color-scheme` y `light-dark()` en `styles.scss`.
 */
@Service()
export class ThemeStore {
  private readonly root = inject(DOCUMENT).documentElement;
  private readonly state = signal<ThemeMode>('system');
  readonly mode = this.state.asReadonly();

  constructor() {
    const saved = readStorage(STORAGE_KEYS.theme);
    this.apply(isMode(saved) ? saved : 'system');
  }

  set(mode: ThemeMode): void {
    writeStorage(STORAGE_KEYS.theme, mode === 'system' ? null : mode);
    this.apply(mode);
  }

  private apply(mode: ThemeMode): void {
    if (mode === 'system') {
      delete this.root.dataset['theme'];
    } else {
      this.root.dataset['theme'] = mode;
    }
    this.state.set(mode);
  }
}
