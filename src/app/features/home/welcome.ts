import { Component, computed, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { TranslocoDirective } from '@jsverse/transloco';
import { RouterLink } from '@angular/router';
import { Goals, Scoreboard } from '../../shared/scoreboard';

/** Portada para visitantes: explica la regla dejando probarla. */
@Component({
  selector: 'app-welcome',
  imports: [MatButton, RouterLink, Scoreboard, TranslocoDirective],
  templateUrl: './welcome.html',
  styleUrl: './welcome.scss',
})
export class Welcome {
  protected readonly local = signal<Goals>(null);
  protected readonly visitor = signal<Goals>(null);
  protected readonly result = signal<{ local: number; visitor: number } | null>(null);
  protected readonly ready = computed(() => this.local() !== null && this.visitor() !== null);
  protected readonly hit = computed(
    () => this.result()?.local === this.local() && this.result()?.visitor === this.visitor(),
  );

  protected toggle(): void {
    const goals = () => Math.floor(Math.random() * 4);
    this.result.update((current) => (current ? null : { local: goals(), visitor: goals() }));
  }
}
