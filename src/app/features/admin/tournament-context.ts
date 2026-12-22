import { httpResource } from '@angular/common/http';
import { inject, Service, signal } from '@angular/core';
import { Tournament } from '../../core/api/models';
import { keepLatest } from '../../shared/keep-latest';
import { AdminApi } from './admin-api';

/** Torneo abierto. Lo provee `TournamentPage` para sus pestañas. */
@Service({ autoProvided: false })
export class TournamentContext {
  private readonly api = inject(AdminApi);
  readonly id = signal<number | null>(null);
  readonly resource = httpResource<Tournament>(() =>
    this.id() ? `${this.api.tournaments}/${this.id()}` : undefined,
  );
  readonly tournament = keepLatest(this.id, this.resource);
}
