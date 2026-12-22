import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { Country } from '../../core/api/models';
import { List } from '../../shared/list/list';
import { Paged } from '../../shared/list/paged';
import { AdminApi } from './admin-api';

@Component({
  selector: 'app-countries',
  imports: [List, MatButton, RouterLink, TranslocoDirective],
  template: `
    <ng-container *transloco="let t; prefix: 'admin'">
      <div class="page-head">
        <h2>{{ t('countries') }}</h2>
        <a matButton="filled" routerLink="/admin/countries/new">{{ t('newCountry') }}</a>
      </div>
      <app-list [list]="countries" [searchLabel]="t('searchCountry')">
        <p empty>{{ t('noCountries') }}</p>
        <ul class="rows">
          @for (country of countries.items(); track country.id) {
            <li>
              <a class="row" [routerLink]="['/admin/countries', country.id]">{{ country.name }}</a>
            </li>
          }
        </ul>
      </app-list>
    </ng-container>
  `,
})
export class Countries {
  private readonly api = inject(AdminApi);
  protected readonly countries = new Paged<Country>(() => this.api.countries);
}
