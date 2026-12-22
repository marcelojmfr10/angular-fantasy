import { HttpClient } from '@angular/common/http';
import { inject, Service } from '@angular/core';
import { Observable } from 'rxjs';
import { API_URL } from '../../core/api/api-url';
import { Prediction } from '../../core/api/models';
import { Score } from './prediction-rules';

@Service()
export class PredictionsApi {
  private readonly http = inject(HttpClient);
  private readonly url = inject(API_URL);

  mine = (groupId: number) => `${this.url}/groups/${groupId}/predictions/me`;
  balance = (groupId: number) => `${this.mine(groupId)}/balance`;
  positions = (groupId: number) => `${this.url}/groups/${groupId}/positions`;
  ofMatch = (groupId: number, matchId: number) =>
    `${this.url}/groups/${groupId}/matches/${matchId}/predictions`;
  match = (matchId: number) => `${this.url}/matches/${matchId}`;

  save(id: number, score: Score): Observable<Prediction> {
    return this.http.patch<Prediction>(`${this.url}/predictions/${id}`, score);
  }
}
