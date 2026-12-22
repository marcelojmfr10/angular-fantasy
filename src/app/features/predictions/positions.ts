import { Component, inject } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { Position } from '../../core/api/models';
import { AuthStore } from '../../core/auth/auth-store';
import { Realtime } from '../../core/realtime/realtime';
import { Avatar } from '../../shared/avatar';
import { List } from '../../shared/list/list';
import { Paged } from '../../shared/list/paged';
import { GroupContext } from '../groups/group-context';
import { PredictionsApi } from './predictions-api';

@Component({
  selector: 'app-positions',
  imports: [Avatar, List, TranslocoDirective],
  template: `
    <app-list
      *transloco="let t; prefix: 'predictions'"
      [list]="positions"
      [searchLabel]="t('searchPerson')"
    >
      <p empty>{{ t('noPositions') }}</p>
      @if (positions.items().length) {
        <table>
          <thead>
            <tr>
              <th scope="col">{{ t('position') }}</th>
              <th scope="col">{{ t('person') }}</th>
              <th scope="col" class="number">{{ t('points') }}</th>
            </tr>
          </thead>
          <tbody>
            @for (row of positions.items(); track row.user.id) {
              <tr [class.mine]="row.user.id === auth.user()?.id">
                <td class="rank">{{ row.position }}</td>
                <td>
                  <span class="person">
                    <app-avatar [person]="row.user" />
                    {{ row.user.firstName }} {{ row.user.lastName }}
                    @if (row.user.id === auth.user()?.id) {
                      ({{ t('you') }})
                    }
                  </span>
                </td>
                <td class="number points">{{ row.points }}</td>
              </tr>
            }
          </tbody>
        </table>
      }
    </app-list>
  `,
  styleUrl: './positions.scss',
})
export class Positions {
  private readonly api = inject(PredictionsApi);
  private readonly context = inject(GroupContext);
  protected readonly auth = inject(AuthStore);
  protected readonly positions = new Paged<Position>(() => {
    const id = this.context.id();
    return id ? this.api.positions(id) : undefined;
  }, 50);

  constructor() {
    const reload = () => this.positions.reload();
    inject(Realtime).watchGroup(this.context.id, { match: reload, members: reload });
  }
}
