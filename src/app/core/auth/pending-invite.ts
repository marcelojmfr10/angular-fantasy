import { readStorage, STORAGE_KEYS, writeStorage } from '../storage';

const MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * Recuerda el enlace de invitación de quien aún no tiene sesión: al registrarse, el correo de
 * confirmación abre otra pestaña y se perdería el `returnUrl`.
 */
export function rememberInvite(url: string, now = Date.now()): void {
  if (/^\/groups\/join\?(.*&)?code=/.test(url)) {
    writeStorage(STORAGE_KEYS.invite, JSON.stringify({ url, savedAt: now }));
  }
}

/** Devuelve la invitación pendiente y la olvida. */
export function takeInvite(now = Date.now()): string | null {
  const raw = readStorage(STORAGE_KEYS.invite);
  writeStorage(STORAGE_KEYS.invite, null);
  try {
    const { url, savedAt } = JSON.parse(raw ?? '{}') as { url?: string; savedAt?: number };
    return url && savedAt && now - savedAt < MAX_AGE_MS ? url : null;
  } catch {
    return null;
  }
}
