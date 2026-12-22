import { Component, computed, inject, input, output, signal } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { Match } from '../../core/api/models';
import { confirm } from '../../shared/confirm-dialog';
import { Fixture } from '../../shared/fixture';
import { followSource } from '../../shared/forms/follow-source';
import { FormError } from '../../shared/forms/form-error';
import { Notifier } from '../../shared/notifier';
import { Goals, Scoreboard } from '../../shared/scoreboard';
import { AdminApi } from './admin-api';

/** Cerrar, corregir o reabrir un partido. Todo pide confirmación: cambia los puntos. */
@Component({
  selector: 'app-match-result',
  imports: [Fixture, FormError, MatButton, Scoreboard, TranslocoDirective],
  template: `
    <section aria-labelledby="result-title" *transloco="let t; prefix: 'admin'">
      <h2 id="result-title">{{ t('result') }}</h2>
      <p class="hint">{{ t(match().isClosed ? 'closedHint' : 'openHint') }}</p>
      <app-fixture stacked [local]="match().local" [visitor]="match().visitor">
        <app-scoreboard
          editable
          label="score.result"
          [disabled]="saving()"
          [localName]="match().local.name"
          [visitorName]="match().visitor.name"
          [local]="goals().local"
          [visitor]="goals().visitor"
          (localChange)="edit({ local: $event })"
          (visitorChange)="edit({ visitor: $event })"
        />
      </app-fixture>
      <app-form-error [error]="error()" />
      <div class="actions">
        <button
          matButton="filled"
          type="button"
          [disabled]="!ready() || saving()"
          (click)="save(match().isClosed ? 'correct' : 'close', goals().local, goals().visitor)"
        >
          {{ t(match().isClosed ? 'correct' : 'close') }}
        </button>
        @if (match().isClosed) {
          <button
            matButton="outlined"
            type="button"
            [disabled]="saving()"
            (click)="save('reopen', null, null)"
          >
            {{ t('reopen') }}
          </button>
        }
      </div>
    </section>
  `,
  styles: `
    section {
      display: grid;
      grid-template-columns: minmax(0, 1fr);
      gap: 0.75rem;
    }
  `,
})
export class MatchResult {
  private readonly api = inject(AdminApi);
  private readonly dialog = inject(MatDialog);
  private readonly notifier = inject(Notifier);
  private readonly transloco = inject(TranslocoService);
  readonly match = input.required<Match>();
  readonly saved = output<Match>();

  /** Guardar la fecha o los equipos no borra un resultado a medio escribir. */
  protected readonly goals = followSource<{ local: Goals; visitor: Goals }>(() => ({
    local: this.match().goalsLocal,
    visitor: this.match().goalsVisitor,
  }));
  protected readonly saving = signal(false);
  protected readonly error = signal<unknown>(null);
  protected readonly ready = computed(() => {
    const { goalsLocal, goalsVisitor } = this.match();
    const { local, visitor } = this.goals();
    return local !== null && visitor !== null && (local !== goalsLocal || visitor !== goalsVisitor);
  });

  protected edit(change: { local?: Goals; visitor?: Goals }): void {
    this.goals.update((goals) => ({ ...goals, ...change }));
  }

  protected async save(
    action: 'close' | 'correct' | 'reopen',
    goalsLocal: Goals,
    goalsVisitor: Goals,
  ): Promise<void> {
    const match = this.match();
    const score = `${match.local.name} ${goalsLocal} : ${goalsVisitor} ${match.visitor.name}`;
    const t = (key: string) => this.transloco.translate(`admin.${key}`, { score });
    const early = action === 'close' && new Date(match.date).getTime() > Date.now();
    const accepted = await confirm(this.dialog, {
      title: t(`${action}Title`),
      text: early ? `${t('notStarted')} ${t('closeText')}` : t(`${action}Text`),
      action: t(action),
    });
    if (!accepted) return;
    this.saving.set(true);
    this.error.set(null);
    try {
      const saved = await firstValueFrom(
        this.api.updateMatch(match.id, { goalsLocal, goalsVisitor }),
      );
      this.notifier.show(`admin.${action}Done`);
      this.saved.emit(saved);
    } catch (failure) {
      this.error.set(failure);
    } finally {
      this.saving.set(false);
    }
  }
}
