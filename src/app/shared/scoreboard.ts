import { booleanAttribute, Component, input, model } from '@angular/core';
import { TranslocoDirective } from '@jsverse/transloco';
import { mdiMinus, mdiPlus } from '@mdi/js';
import { Icon } from './icon';

export type Goals = number | null;
const MAX_GOALS = 99;

/** Texto del campo a goles: vacío es "sin pronóstico"; lo que no sea dígito se descarta. */
export function parseGoals(text: string): Goals {
  const digits = text.replace(/\D/g, '').slice(0, 2);
  return digits === '' ? null : Number(digits);
}

/** Marcador de un partido: resultado fijo o, con `editable`, pronóstico con botones y teclado. */
@Component({
  selector: 'app-scoreboard',
  imports: [Icon, TranslocoDirective],
  templateUrl: './scoreboard.html',
  styleUrl: './scoreboard.scss',
})
export class Scoreboard {
  readonly local = model<Goals>(null);
  readonly visitor = model<Goals>(null);
  readonly localName = input.required<string>();
  readonly visitorName = input.required<string>();
  readonly editable = input(false, { transform: booleanAttribute });
  readonly disabled = input(false);
  /** Clave de traducción del grupo editable. */
  readonly label = input('score.prediction');

  protected readonly mdiPlus = mdiPlus;
  protected readonly mdiMinus = mdiMinus;
  protected readonly maxGoals = MAX_GOALS;
  protected readonly sides = [
    { goals: this.local, name: this.localName },
    { goals: this.visitor, name: this.visitorName },
  ];

  protected step(side: (typeof this.sides)[number], by: 1 | -1): void {
    side.goals.update((goals) =>
      goals === null ? 0 : Math.min(MAX_GOALS, Math.max(0, goals + by)),
    );
  }

  protected type(side: (typeof this.sides)[number], field: HTMLInputElement): void {
    const goals = parseGoals(field.value);
    side.goals.set(goals);
    field.value = goals?.toString() ?? '';
  }
}
