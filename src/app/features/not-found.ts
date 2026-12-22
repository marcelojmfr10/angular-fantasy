import { Component } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';

@Component({
  selector: 'app-not-found',
  imports: [MatButton, RouterLink, TranslocoDirective],
  template: `
    <ng-container *transloco="let t; prefix: 'notFound'">
      <h1>{{ t('title') }}</h1>
      <p>{{ t('text') }}</p>
      <a matButton="filled" routerLink="/">{{ t('back') }}</a>
    </ng-container>
  `,
  styles: `
    :host {
      display: grid;
      justify-items: start;
      gap: 1rem;
      padding-block: 2rem;
    }
  `,
})
export class NotFound {}
