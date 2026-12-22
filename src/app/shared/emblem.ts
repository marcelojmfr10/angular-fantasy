import { Component, computed, input } from '@angular/core';

/** Imagen de un grupo, torneo o equipo; sin imagen, sus iniciales. Decorativa. */
@Component({
  selector: 'app-emblem',
  template: `
    @if (url(); as src) {
      <img [src]="src" alt="" loading="lazy" />
    } @else {
      <span [attr.data-initials]="initials()"></span>
    }
  `,
  styles: `
    :host {
      display: grid;
      flex: none;
      place-items: center;
      width: var(--emblem-size, 3rem);
      height: var(--emblem-size, 3rem);
      overflow: hidden;
      border-radius: 6px;
      background: var(--mat-sys-secondary-container);
      color: var(--mat-sys-on-secondary-container);
      font-size: calc(var(--emblem-size, 3rem) * 0.4);
      font-stretch: 70%;
      font-weight: 700;
      line-height: 1;
    }
    :host:has(img) {
      background: transparent;
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: contain;
    }
    span::before {
      content: attr(data-initials) / '';
    }
  `,
})
export class Emblem {
  readonly name = input.required<string>();
  readonly url = input<string | null>(null);
  protected readonly initials = computed(() =>
    this.name()
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((word) => Array.from(word)[0] ?? '')
      .join('')
      .toUpperCase(),
  );
}
