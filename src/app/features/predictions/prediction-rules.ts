import { Goals } from '../../shared/scoreboard';

export interface Score {
  goalsLocal: Goals;
  goalsVisitor: Goals;
}

/** Los pronósticos se cierran este tiempo antes del partido (igual que en la API). */
export const CUTOFF_MS = 10 * 60 * 1000;
const RECHECK_MS = 30_000;
const MAX_WAIT_MS = 60 * 60 * 1000;

export const deadline = (matchDate: string): number => new Date(matchDate).getTime() - CUTOFF_MS;

/** Qué se puede hacer con lo escrito: los dos marcadores van juntos; los dos vacíos lo borran. */
export function draftAction(
  saved: Score,
  draft: Score | undefined,
): 'none' | 'incomplete' | 'save' | 'clear' {
  if (
    !draft ||
    (draft.goalsLocal === saved.goalsLocal && draft.goalsVisitor === saved.goalsVisitor)
  ) {
    return 'none';
  }
  if (draft.goalsLocal === null && draft.goalsVisitor === null) return 'clear';
  return draft.goalsLocal === null || draft.goalsVisitor === null ? 'incomplete' : 'save';
}

/** Tiempo hasta el cierre en minutos enteros, solo el último día. */
export function closesIn(
  matchDate: string,
  now: number,
): { hours: number; minutes: number } | null {
  const left = deadline(matchDate) - now;
  if (left <= 0 || left > 24 * 60 * 60 * 1000) return null;
  const minutes = Math.ceil(left / 60_000);
  return { hours: Math.floor(minutes / 60), minutes: minutes % 60 };
}

/**
 * Cuánto esperar para volver a consultar qué partidos siguen abiertos. Decide la API, no el reloj
 * del equipo: si aquí ya venció y allí no, se repite en 30 segundos.
 */
export function nextCheck(openMatchDates: string[], now: number): number | null {
  if (openMatchDates.length === 0) return null;
  const left = Math.min(...openMatchDates.map(deadline)) - now;
  return left < 0 ? RECHECK_MS : Math.min(left + 1000, MAX_WAIT_MS);
}
