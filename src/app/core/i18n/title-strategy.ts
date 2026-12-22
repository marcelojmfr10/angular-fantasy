import { inject, Service, signal } from '@angular/core';
import { toObservable, takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Title } from '@angular/platform-browser';
import { RouterStateSnapshot, TitleStrategy } from '@angular/router';
import { TranslocoService } from '@jsverse/transloco';
import { of, switchMap } from 'rxjs';

/** El `title` de cada ruta es una clave de traducción. Se actualiza al cambiar de idioma. */
@Service({ autoProvided: false })
export class TranslatedTitleStrategy extends TitleStrategy {
  private readonly key = signal<string | null>(null);

  constructor() {
    super();
    const title = inject(Title);
    const transloco = inject(TranslocoService);
    toObservable(this.key)
      .pipe(
        switchMap((key) => (key ? transloco.selectTranslate<string>(key) : of(null))),
        takeUntilDestroyed(),
      )
      .subscribe((text) => title.setTitle(text ? `${text} | Fantasy` : 'Fantasy'));
  }

  override updateTitle(snapshot: RouterStateSnapshot): void {
    this.key.set(this.buildTitle(snapshot) ?? null);
  }
}
