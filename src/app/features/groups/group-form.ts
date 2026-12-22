import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input, linkedSignal, signal } from '@angular/core';
import { form, FormField, FormRoot, maxLength, required } from '@angular/forms/signals';
import { MatButton } from '@angular/material/button';
import { MatDialog } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInput } from '@angular/material/input';
import { MatOption, MatSelect } from '@angular/material/select';
import { MatSlideToggle } from '@angular/material/slide-toggle';
import { Router, RouterLink } from '@angular/router';
import { TranslocoDirective, TranslocoService } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';
import { API_URL } from '../../core/api/api-url';
import { Group, TournamentOption } from '../../core/api/models';
import { confirm } from '../../shared/confirm-dialog';
import { FieldError } from '../../shared/forms/field-error';
import { FormError } from '../../shared/forms/form-error';
import { requiredText, submission } from '../../shared/forms/form-tools';
import { ImageField } from '../../shared/forms/image-field';
import { TextField } from '../../shared/forms/text-field';
import { Notifier } from '../../shared/notifier';
import { GroupsApi } from './groups-api';

/** Crear (sin `group`) o editar un grupo. */
@Component({
  selector: 'app-group-form',
  imports: [
    FieldError,
    FormError,
    FormField,
    FormRoot,
    ImageField,
    MatButton,
    MatFormFieldModule,
    MatInput,
    MatOption,
    MatSelect,
    MatSlideToggle,
    RouterLink,
    TextField,
    TranslocoDirective,
  ],
  templateUrl: './group-form.html',
})
export class GroupForm {
  private readonly api = inject(GroupsApi);
  private readonly apiUrl = inject(API_URL);
  private readonly router = inject(Router);
  private readonly dialog = inject(MatDialog);
  private readonly notifier = inject(Notifier);
  private readonly transloco = inject(TranslocoService);

  readonly group = input<Group>();

  protected readonly tournaments = httpResource<TournamentOption[]>(() =>
    this.group() ? undefined : `${this.apiUrl}/tournaments/options`,
  );
  protected readonly noTournaments = computed(
    () => this.tournaments.hasValue() && this.tournaments.value().length === 0,
  );
  protected readonly error = signal<unknown>(null);
  protected readonly removeError = signal<unknown>(null);
  protected readonly image = signal<File | null>(null);
  protected readonly model = linkedSignal(() => {
    const group = this.group();
    return {
      name: group?.name ?? '',
      tournamentId: group?.tournamentId ?? (null as number | null),
      remarks: group?.remarks ?? '',
      isActive: group?.isActive ?? true,
    };
  });
  protected readonly form = form(
    this.model,
    (path) => {
      requiredText(path.name, 100);
      required(path.tournamentId);
      maxLength(path.remarks, 2000);
    },
    {
      submission: submission(this.error, async () => {
        const { name, tournamentId, remarks, isActive } = this.model();
        const group = this.group();
        const saved = await firstValueFrom(
          group
            ? this.api.update(group.id, { name, remarks, isActive }, this.image())
            : this.api.create({ name, remarks, tournamentId: tournamentId! }, this.image()),
        );
        this.notifier.show(group ? 'common.saved' : 'groups.created');
        await this.router.navigate(['/groups', saved.id], { replaceUrl: true });
      }),
    },
  );

  protected async remove(group: Group): Promise<void> {
    const t = (key: string) => this.transloco.translate(`groups.${key}`, { name: group.name });
    const accepted = await confirm(this.dialog, {
      title: t('removeTitle'),
      text: t('removeText'),
      action: t('remove'),
    });
    if (!accepted) return;
    this.removeError.set(null);
    try {
      await firstValueFrom(this.api.remove(group.id));
      this.notifier.show('groups.removed');
      await this.router.navigateByUrl('/', { replaceUrl: true });
    } catch (failure) {
      this.removeError.set(failure);
    }
  }
}
