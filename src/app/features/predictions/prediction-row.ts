import { Component, computed, inject, input, output } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { RouterLink } from '@angular/router';
import { TranslocoDirective } from '@jsverse/transloco';
import { Prediction } from '../../core/api/models';
import { DateFormats } from '../../core/i18n/date-formats';
import { Fixture } from '../../shared/fixture';
import { FormError } from '../../shared/forms/form-error';
import { Goals, Scoreboard } from '../../shared/scoreboard';
import { closesIn, draftAction, Score } from './prediction-rules';

/** Un partido sin resultado, con el pronóstico propio. Editable si `prediction.isOpen`. */
@Component({
  selector: 'app-prediction-row',
  imports: [Fixture, FormError, MatButton, RouterLink, Scoreboard, TranslocoDirective],
  templateUrl: './prediction-row.html',
  styleUrl: './prediction-row.scss',
})
export class PredictionRow {
  protected readonly dates = inject(DateFormats);
  readonly prediction = input.required<Prediction>();
  readonly now = input.required<number>();
  readonly draft = input<Score>();
  /** El usuario está activo en el grupo. */
  readonly allowed = input(false);
  readonly saving = input(false);
  readonly error = input<unknown>();
  readonly edited = output<Score>();
  readonly saved = output();

  protected readonly shown = computed<Score>(() => this.draft() ?? this.prediction());
  protected readonly action = computed(() => draftAction(this.prediction(), this.draft()));
  protected readonly isPredicted = computed(() => this.prediction().goalsLocal !== null);
  protected readonly closing = computed(() => closesIn(this.prediction().match.date, this.now()));

  protected edit(change: { local?: Goals; visitor?: Goals }): void {
    const { goalsLocal, goalsVisitor } = this.shown();
    this.edited.emit({
      goalsLocal: change.local !== undefined ? change.local : goalsLocal,
      goalsVisitor: change.visitor !== undefined ? change.visitor : goalsVisitor,
    });
  }
}
