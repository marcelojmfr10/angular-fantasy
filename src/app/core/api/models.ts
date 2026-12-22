/** Contratos de la API (ver el README de nest-fantasy). */
export type Role = 'ADMIN' | 'USER';

export interface Page<T> {
  data: T[];
  meta: { total: number; page: number; limit: number; pages: number };
}

export interface User {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  phone: string | null;
  photoUrl: string | null;
  role: Role;
  countryId: number;
}

export interface Country {
  id: number;
  name: string;
}

export type PersonSummary = Pick<User, 'id' | 'firstName' | 'lastName' | 'photoUrl'>;

export interface TournamentOption {
  id: number;
  name: string;
  imageUrl: string | null;
}

export interface Group {
  id: number;
  name: string;
  imageUrl: string | null;
  isActive: boolean;
  remarks: string | null;
  adminId: string;
  admin: PersonSummary;
  tournamentId: number;
  tournament: TournamentOption;
  _count: { members: number };
  /** Solo en los grupos propios. */
  code?: string;
}

export interface Member {
  id: number;
  groupId: number;
  isActive: boolean;
  user: PersonSummary;
}

export interface TeamSummary {
  id: number;
  name: string;
  imageUrl: string | null;
  isImageSquare: boolean;
}

export interface Team extends TeamSummary {
  countryId: number;
  country: Country;
}

/** Equipo inscrito en un torneo. */
export interface EnrolledTeam {
  id: number;
  team: TeamSummary & { country: Country };
}

export interface Tournament extends TournamentOption {
  isActive: boolean;
  remarks: string | null;
  _count: { tournamentTeams: number; matches: number; groups: number };
}

/** Datos de un partido dentro de un pronóstico. */
export interface MatchSummary {
  id: number;
  /** ISO en UTC. */
  date: string;
  isClosed: boolean;
  goalsLocal: number | null;
  goalsVisitor: number | null;
  local: TeamSummary;
  visitor: TeamSummary;
}

export interface Match extends MatchSummary {
  tournamentId: number;
  isActive: boolean;
  localId: number;
  visitorId: number;
  tournament: { id: number; name: string };
}

export interface Prediction {
  id: number;
  groupId: number;
  matchId: number;
  goalsLocal: number | null;
  goalsVisitor: number | null;
  points: number | null;
  /** Calculado por la API al responder: todavía se puede editar. */
  isOpen: boolean;
  match: MatchSummary;
}

export type BalancePage = Page<Prediction> & { totalPoints: number };

export interface MemberPrediction {
  id: number;
  goalsLocal: number | null;
  goalsVisitor: number | null;
  points: number | null;
  user: PersonSummary;
}

export interface Position {
  position: number;
  points: number;
  user: PersonSummary;
}

export interface LoginResult {
  accessToken: string;
  expiresIn: number | string;
  user: User;
}
