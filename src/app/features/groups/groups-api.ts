import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { map, Observable } from 'rxjs';
import { API_URL } from '../../core/api/api-url';
import { Group, Member, Page, User } from '../../core/api/models';
import { toFormData } from '../../shared/forms/form-data';

export interface GroupChanges {
  name: string;
  /** Solo al crear: el torneo de un grupo no cambia. */
  tournamentId?: number;
  remarks: string;
  isActive?: boolean;
}

/** Quien administra el grupo, o un ADMIN. La API lo vuelve a comprobar. */
export const canManage = (user: User | null, group: Group | undefined): boolean =>
  !!user && !!group && (user.role === 'ADMIN' || group.adminId === user.id);

@Service()
export class GroupsApi {
  private readonly http = inject(HttpClient);
  readonly url = `${inject(API_URL)}/groups`;

  /** El detalle no trae el código: solo aparece en los grupos propios. */
  code(groupId: number): Observable<string | null> {
    return this.http
      .get<Page<Group>>(this.url, { params: { limit: 200 } })
      .pipe(map(({ data }) => data.find((group) => group.id === groupId)?.code ?? null));
  }

  create(changes: GroupChanges, image: File | null): Observable<Group> {
    return this.http.post<Group>(this.url, toFormData({ ...changes }, image));
  }

  update(id: number, changes: GroupChanges, image: File | null): Observable<Group> {
    return this.http.patch<Group>(`${this.url}/${id}`, toFormData({ ...changes }, image));
  }

  remove(id: number): Observable<void> {
    return this.http.delete<void>(`${this.url}/${id}`);
  }

  join(code: string): Observable<Member> {
    return this.http.post<Member>(`${this.url}/join`, { code });
  }

  addMember(groupId: number, userId: string): Observable<Member> {
    return this.http.post<Member>(`${this.url}/${groupId}/members`, { userId });
  }

  setActive(groupId: number, memberId: number, isActive: boolean): Observable<Member> {
    return this.http.patch<Member>(`${this.url}/${groupId}/members/${memberId}`, { isActive });
  }
}
