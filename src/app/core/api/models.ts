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

export interface LoginResult {
  accessToken: string;
  expiresIn: number | string;
  user: User;
}
