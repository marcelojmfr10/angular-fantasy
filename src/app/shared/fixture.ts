import { booleanAttribute, Component, input } from '@angular/core';
import { TeamSummary } from '../core/api/models';
import { Emblem } from './emblem';

/** Local, marcador (contenido) y visitante. `stacked` baja el marcador en pantallas angostas. */
@Component({
  selector: 'app-fixture',
  imports: [Emblem],
  template: `
    <div class="team">
      <app-emblem [name]="local().name" [url]="local().imageUrl" />
      <span>{{ local().name }}</span>
    </div>
    <div class="score"><ng-content /></div>
    <div class="team visitor">
      <app-emblem [name]="visitor().name" [url]="visitor().imageUrl" />
      <span>{{ visitor().name }}</span>
    </div>
  `,
  styleUrl: './fixture.scss',
  host: { '[class.stacked]': 'stacked()' },
})
export class Fixture {
  readonly local = input.required<TeamSummary>();
  readonly visitor = input.required<TeamSummary>();
  readonly stacked = input(false, { transform: booleanAttribute });
}
