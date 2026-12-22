import { Component, inject } from '@angular/core';
import { AuthStore } from '../../core/auth/auth-store';
import { MyGroups } from '../groups/my-groups';
import { Welcome } from './welcome';

@Component({
  selector: 'app-home',
  imports: [MyGroups, Welcome],
  template: `
    @if (auth.isAuthenticated()) {
      <app-my-groups />
    } @else {
      <app-welcome />
    }
  `,
})
export class Home {
  protected readonly auth = inject(AuthStore);
}
