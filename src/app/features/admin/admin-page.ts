import { Component } from '@angular/core';
import { MatTabsModule } from '@angular/material/tabs';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

@Component({
  selector: 'app-admin-page',
  imports: [MatTabsModule, RouterLink, RouterLinkActive, RouterOutlet, TranslocoDirective],
  template: `
    <div class="tabbed" *transloco="let t; prefix: 'admin'">
      <h1>{{ t('title') }}</h1>
      <nav
        mat-tab-nav-bar
        mat-stretch-tabs="false"
        [tabPanel]="panel"
        [attr.aria-label]="t('sections')"
      >
        @for (tab of tabs; track tab) {
          <a
            mat-tab-link
            routerLinkActive
            #active="routerLinkActive"
            [routerLink]="['/admin', tab]"
            [active]="active.isActive"
            >{{ t(tab) }}</a
          >
        }
      </nav>
      <mat-tab-nav-panel #panel>
        <router-outlet />
      </mat-tab-nav-panel>
    </div>
  `,
})
export class AdminPage {
  protected readonly tabs = ['tournaments', 'teams', 'countries', 'users'];
}
