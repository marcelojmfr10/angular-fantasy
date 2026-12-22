import { Component, inject } from '@angular/core';
import { MatButton } from '@angular/material/button';
import { MAT_DIALOG_DATA, MatDialog, MatDialogModule } from '@angular/material/dialog';
import { TranslocoDirective } from '@jsverse/transloco';
import { firstValueFrom } from 'rxjs';

export interface Confirmation {
  title: string;
  text: string;
  /** Verbo del botón, igual al de la acción que abrió el diálogo. */
  action: string;
}

@Component({
  imports: [MatButton, MatDialogModule, TranslocoDirective],
  template: `
    <h2 mat-dialog-title>{{ data.title }}</h2>
    <mat-dialog-content>{{ data.text }}</mat-dialog-content>
    <mat-dialog-actions align="end" *transloco="let t">
      <button matButton type="button" [mat-dialog-close]="false">{{ t('common.cancel') }}</button>
      <button matButton="filled" type="button" [mat-dialog-close]="true">{{ data.action }}</button>
    </mat-dialog-actions>
  `,
})
export class ConfirmDialog {
  protected readonly data = inject<Confirmation>(MAT_DIALOG_DATA);
}

export async function confirm(dialog: MatDialog, data: Confirmation): Promise<boolean> {
  const opened = dialog.open<ConfirmDialog, Confirmation, boolean>(ConfirmDialog, {
    data,
    maxWidth: 'min(28rem, calc(100vw - 2rem))',
  });
  return (await firstValueFrom(opened.afterClosed())) === true;
}
