import { Match } from '../../core/api/models';
import { MatchChanges } from './admin-api';

const two = (value: number) => String(value).padStart(2, '0');

/** Fecha de la API (UTC) al formato local de `<input type="datetime-local">`. */
export function toLocalInput(iso: string): string {
  const date = new Date(iso);
  const day = `${date.getFullYear()}-${two(date.getMonth() + 1)}-${two(date.getDate())}`;
  return `${day}T${two(date.getHours())}:${two(date.getMinutes())}`;
}

/**
 * Solo lo que cambió: la API vuelve a validar los equipos si se envían, y el campo de fecha no
 * conserva los segundos.
 */
export function matchChanges(
  match: Match | undefined,
  { date, localId, visitorId }: { date: string; localId: number | null; visitorId: number | null },
): MatchChanges {
  const changes: MatchChanges = {};
  if (!match || date !== toLocalInput(match.date)) changes.date = new Date(date).toISOString();
  if (!match || localId !== match.localId || visitorId !== match.visitorId) {
    changes.localId = localId!;
    changes.visitorId = visitorId!;
  }
  return changes;
}
