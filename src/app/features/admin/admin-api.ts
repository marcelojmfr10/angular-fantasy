import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../core/api/api-url';
import { Country, Match, Team, Tournament } from '../../core/api/models';
import { toFormData } from '../../shared/forms/form-data';

export interface TournamentChanges {
  name: string;
  remarks: string;
  isActive: boolean;
}

export interface TeamChanges {
  name: string;
  countryId: number;
}

export interface MatchChanges {
  /** ISO en UTC. */
  date?: string;
  localId?: number;
  visitorId?: number;
  /** Los dos marcadores van juntos: con valor cierran el partido, en `null` lo reabren. */
  goalsLocal?: number | null;
  goalsVisitor?: number | null;
}

/** Escrituras de catálogos y partidos. Los permisos los aplica la API. */
@Service()
export class AdminApi {
  private readonly http = inject(HttpClient);
  private readonly api = inject(API_URL);
  readonly countries = `${this.api}/countries`;
  readonly teams = `${this.api}/teams`;
  readonly tournaments = `${this.api}/tournaments`;
  readonly matches = `${this.api}/matches`;
  readonly users = `${this.api}/users`;

  saveCountry(id: string | undefined, name: string): Observable<Country> {
    return this.save(this.countries, id, { name });
  }

  saveTeam(id: string | undefined, changes: TeamChanges, image: File | null): Observable<Team> {
    return this.save(this.teams, id, toFormData({ ...changes }, image));
  }

  saveTournament(
    id: string | undefined,
    changes: TournamentChanges,
    image: File | null,
  ): Observable<Tournament> {
    return this.save(this.tournaments, id, toFormData({ ...changes }, image));
  }

  createMatch(tournamentId: number, changes: MatchChanges): Observable<Match> {
    return this.http.post<Match>(`${this.tournaments}/${tournamentId}/matches`, changes);
  }

  updateMatch(id: number, changes: MatchChanges): Observable<Match> {
    return this.http.patch<Match>(`${this.matches}/${id}`, changes);
  }

  enroll(tournamentId: number, teamId: number): Observable<unknown> {
    return this.http.post(`${this.tournaments}/${tournamentId}/teams`, { teamId });
  }

  withdraw(tournamentId: number, teamId: number): Observable<void> {
    return this.http.delete<void>(`${this.tournaments}/${tournamentId}/teams/${teamId}`);
  }

  /** `url` completa del registro. */
  remove(url: string): Observable<void> {
    return this.http.delete<void>(url);
  }

  private save<T>(url: string, id: string | undefined, body: unknown): Observable<T> {
    return id ? this.http.patch<T>(`${url}/${id}`, body) : this.http.post<T>(url, body);
  }
}
