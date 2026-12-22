import { Component, computed, effect, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { Prediction } from '../../core/api/models';
import { AuthStore } from '../../core/auth/auth-store';
import { errorCode } from '../../core/errors/error-key';
import { DateFormats } from '../../core/i18n/date-formats';
import { Realtime } from '../../core/realtime/realtime';
import { confirm } from '../../shared/confirm-dialog';
import { List } from '../../shared/list/list';
import { Paged } from '../../shared/list/paged';
import { Notifier } from '../../shared/notifier';
import { GroupContext } from '../groups/group-context';
import { nextCheck, Score } from './prediction-rules';
import { PredictionRow } from './prediction-row';
import { PredictionsApi } from './predictions-api';

const hasResult = ({ match }: Prediction) =>
  match.goalsLocal !== null && match.goalsVisitor !== null;

const sameScore = (a: Score, b: Score) =>
  a.goalsLocal === b.goalsLocal && a.goalsVisitor === b.goalsVisitor;

/** Copia con la entrada cambiada; `undefined` la quita. */
function withEntry<T>(
  all: Readonly<Record<number, T>>,
  id: number,
  value: T | undefined,
): Record<number, T> {
  const copy = { ...all };
  if (value === undefined) delete copy[id];
  else copy[id] = value;
  return copy;
}

@Component({
  selector: 'app-my-predictions',
  imports: [List, PredictionRow, RouterLink, TranslocoDirective],
  templateUrl: './my-predictions.html',
  styleUrl: './my-predictions.scss',
})
export class MyPredictions {
  private readonly api = inject(PredictionsApi);
  private readonly auth = inject(AuthStore);
  private readonly dates = inject(DateFormats);
  private readonly dialog = inject(MatDialog);
  private readonly notifier = inject(Notifier);
  private readonly transloco = inject(TranslocoService);
  protected readonly context = inject(GroupContext);

  /** Todo el torneo en una página: así se agrupa por día y no se pierde lo escrito al paginar. */
  protected readonly predictions = new Paged<Prediction>(() => {
    const id = this.context.id();
    return id ? this.api.mine(id) : undefined;
  }, 200);

  protected readonly waiting = computed(() =>
    this.predictions.items().filter((item) => !item.isOpen && !hasResult(item)),
  );
  protected readonly days = computed(() => {
    const days = new Map<string, Prediction[]>();
    for (const item of this.predictions.items().filter(({ isOpen }) => isOpen)) {
      const day = this.dates.day(item.match.date);
      days.set(day, [...(days.get(day) ?? []), item]);
    }
    return [...days].map(([day, items]) => ({ day, items }));
  });
  protected readonly nothingLeft = computed(
    () =>
      this.predictions.items().length > 0 &&
      this.waiting().length === 0 &&
      this.days().length === 0,
  );

  /** Lo escrito sin guardar vive aparte de los datos: una recarga no lo pisa. */
  private readonly drafts = signal<Readonly<Record<number, Score>>>({});
  protected readonly saving = signal<ReadonlySet<number>>(new Set());
  protected readonly errors = signal<Readonly<Record<number, unknown>>>({});
  protected readonly now = signal(Date.now());

  /** Cuenta también los de partidos ocultos por la búsqueda; no los de partidos ya cerrados. */
  readonly hasDrafts = computed(() => {
    const closed = new Set(
      this.predictions
        .items()
        .filter(({ isOpen }) => !isOpen)
        .map(({ id }) => id),
    );
    return Object.keys(this.drafts()).some((id) => !closed.has(Number(id)));
  });

  constructor() {
    effect((onCleanup) => {
      const timer = setInterval(() => this.now.set(Date.now()), 5000);
      onCleanup(() => clearInterval(timer));
    });
    inject(Realtime).watchGroup(this.context.id, { match: () => this.predictions.reload() });
    this.announceResults();
    // Al vencer un plazo, preguntar a la API qué sigue abierto.
    effect((onCleanup) => {
      const open = this.predictions.items().filter(({ isOpen }) => isOpen);
      // Si la consulta falla, la lista no cambia: hay que volver a programarla igual.
      this.predictions.error();
      const wait = nextCheck(
        open.map(({ match }) => match.date),
        Date.now(),
      );
      if (wait === null) return;
      const timer = setTimeout(() => this.predictions.reload(), wait);
      onCleanup(() => clearTimeout(timer));
    });
  }

  /** Un partido que termina sale de esta lista: decir por qué. */
  private announceResults(): void {
    let before = new Set<number>();
    effect(() => {
      const items = this.predictions.items();
      const ended = items.filter((item) => before.has(item.id) && hasResult(item));
      before = new Set(items.filter((item) => !hasResult(item)).map(({ id }) => id));
      if (ended.length === 0) return;
      const { local, visitor, goalsLocal, goalsVisitor } = ended[0].match;
      this.notifier.show(ended.length === 1 ? 'predictions.final' : 'predictions.finals', {
        local: local.name,
        visitor: visitor.name,
        goalsLocal,
        goalsVisitor,
        count: ended.length,
      });
    });
  }

  protected draft(id: number): Score | undefined {
    return this.drafts()[id];
  }

  protected edit(prediction: Prediction, draft: Score): void {
    this.setError(prediction.id, undefined);
    // Durante el guardado, lo guardado está a punto de cambiar: el borrador se conserva siempre.
    const same = !this.saving().has(prediction.id) && sameScore(draft, prediction);
    this.setDraft(prediction.id, same ? undefined : draft);
  }

  protected async save({ id }: Prediction): Promise<void> {
    const sent = this.drafts()[id];
    if (!sent) return;
    this.setError(id, undefined);
    this.saving.update((ids) => new Set(ids).add(id));
    try {
      const saved = await firstValueFrom(this.api.save(id, sent));
      this.predictions.replace((item) => item.id === id, saved);
      // Si siguió escribiendo mientras se guardaba, ese borrador se conserva.
      this.dropDraft(id, sent);
      this.dropDraft(id, saved);
    } catch (failure) {
      this.setError(id, failure);
      const current = this.predictions.items().find((item) => item.id === id);
      if (current) this.dropDraft(id, current);
      if (errorCode(failure) === 'ERR018') this.predictions.reload();
      if (errorCode(failure) === 'ERR019') this.context.membership.reload();
    } finally {
      this.saving.update((ids) => new Set([...ids].filter((other) => other !== id)));
    }
  }

  /** Guard de salida: avisa antes de perder pronósticos sin guardar. */
  confirmLeave(): boolean | Promise<boolean> {
    if (!this.hasDrafts() || !this.auth.isAuthenticated()) return true;
    const t = (key: string) => this.transloco.translate(`predictions.${key}`);
    return confirm(this.dialog, {
      title: t('unsavedTitle'),
      text: t('unsavedText'),
      action: t('leave'),
    });
  }

  /** Quita el borrador si dice lo mismo que `score`. */
  private dropDraft(id: number, score: Score): void {
    const draft = this.drafts()[id];
    if (draft && sameScore(draft, score)) this.setDraft(id, undefined);
  }

  private setDraft(id: number, draft: Score | undefined): void {
    this.drafts.update((all) => withEntry(all, id, draft));
  }

  private setError(id: number, error: unknown): void {
    this.errors.update((all) => withEntry(all, id, error));
  }
}
