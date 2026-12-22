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

export interface LoginResult {
  accessToken: string;
  expiresIn: number | string;
  user: User;
}
