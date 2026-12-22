import { Component, computed, input } from '@angular/core';

export interface Person {
  firstName: string;
  lastName: string;
  photoUrl: string | null;
}

/** Foto o iniciales. Decorativo: el nombre se escribe al lado. */
@Component({
  selector: 'app-avatar',
  template: `
    @if (person().photoUrl; as url) {
      <img [src]="url" alt="" loading="lazy" />
    } @else {
      <span [attr.data-initials]="initials()"></span>
    }
  `,
  styles: `
    :host {
      display: grid;
      flex: none;
      place-items: center;
      width: var(--avatar-size, 2.5rem);
      height: var(--avatar-size, 2.5rem);
      overflow: hidden;
      border-radius: 50%;
      background: var(--mat-sys-secondary-container);
      color: var(--mat-sys-on-secondary-container);
      font-size: calc(var(--avatar-size, 2.5rem) * 0.4);
      font-stretch: 80%;
      font-weight: 650;
      line-height: 1;
    }
    /* En CSS para que no cuenten como texto visible del botón que contiene el avatar. */
    span::before {
      content: attr(data-initials) / '';
    }
    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  `,
})
export class Avatar {
  readonly person = input.required<Person>();
  protected readonly initials = computed(() =>
    [this.person().firstName, this.person().lastName]
      .map((name) => Array.from(name.trim())[0] ?? '')
      .join('')
      .toUpperCase(),
  );
}
