import { Clipboard } from '@angular/cdk/clipboard';
import {
  Component,
  computed,
  DOCUMENT,
  effect,
  inject,
  input,
  numberAttribute,
} from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { MatButton } from '@angular/material/button';
import { MatTabsModule } from '@angular/material/tabs';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { AuthStore } from '../../core/auth/auth-store';
import { Emblem } from '../../shared/emblem';
import { LoadState } from '../../shared/list/load-state';
import { Notifier } from '../../shared/notifier';
import { GroupContext } from './group-context';
import { GroupsApi } from './groups-api';

@Component({
  selector: 'app-group-page',
  imports: [
    Emblem,
    LoadState,
    MatButton,
    MatTabsModule,
    RouterLink,
    RouterLinkActive,
    RouterOutlet,
    TranslocoDirective,
  ],
  providers: [GroupContext],
  templateUrl: './group-page.html',
  styleUrl: './group-page.scss',
})
export class GroupPage {
  private readonly api = inject(GroupsApi);
  private readonly auth = inject(AuthStore);
  private readonly clipboard = inject(Clipboard);
  private readonly notifier = inject(Notifier);
  private readonly router = inject(Router);
  private readonly origin = inject(DOCUMENT).location.origin;
  protected readonly context = inject(GroupContext);

  readonly id = input.required({ transform: numberAttribute });

  protected readonly code = rxResource({
    params: () => this.context.member()?.groupId,
    stream: ({ params }) => this.api.code(params),
  });
  protected readonly tabs = computed(() => {
    if (!this.auth.isAuthenticated()) return ['positions'];
    return this.context.isOutsider()
      ? ['positions', 'members']
      : ['predictions', 'positions', 'balance', 'members'];
  });

  constructor() {
    effect(() => this.context.id.set(this.id()));
    // Quien no pertenece no tiene pronósticos: ve las posiciones.
    effect(() => {
      if (this.context.isOutsider() && /\/(predictions|balance)$/.test(this.router.url)) {
        void this.router.navigate(['/groups', this.id(), 'positions'], { replaceUrl: true });
      }
    });
  }

  protected copyLink(code: string): void {
    const copied = this.clipboard.copy(`${this.origin}/groups/join?code=${code}`);
    this.notifier.show(copied ? 'groups.linkCopied' : 'groups.linkNotCopied');
  }
}
