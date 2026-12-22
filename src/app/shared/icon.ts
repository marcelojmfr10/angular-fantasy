import { Component, input } from '@angular/core';

/** Icono decorativo de `@mdi/js`: `<app-icon [path]="mdiHome" />`. El texto va en el control. */
@Component({
  selector: 'app-icon',
  template: `<svg viewBox="0 0 24 24" aria-hidden="true"><path [attr.d]="path()" /></svg>`,
  styles: `
    :host {
      display: inline-flex;
      flex: none;
    }
    svg {
      width: 1.5rem;
      height: 1.5rem;
      fill: currentColor;
    }
  `,
})
export class Icon {
  readonly path = input.required<string>();
}
