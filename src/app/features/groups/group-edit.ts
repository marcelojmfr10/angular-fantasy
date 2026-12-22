import { httpResource } from '@angular/common/http';
import { Component, computed, inject, input } from '@angular/core';
import { TranslocoPipe } from '@jsverse/transloco';
import { Group } from '../../core/api/models';
import { AuthStore } from '../../core/auth/auth-store';
import { LoadState } from '../../shared/list/load-state';
import { GroupForm } from './group-form';
import { canManage, GroupsApi } from './groups-api';

@Component({
  selector: 'app-group-edit',
  imports: [GroupForm, LoadState, TranslocoPipe],
  template: `
    @if (current(); as group) {
      @if (allowed()) {
        <app-group-form [group]="group" />
      } @else {
        <p>{{ 'errors.forbidden' | transloco }}</p>
      }
    } @else {
      <app-load-state
        [loading]="resource.isLoading()"
        [error]="resource.error()"
        (retry)="resource.reload()"
      />
    }
  `,
})
export class GroupEdit {
  private readonly api = inject(GroupsApi);
  private readonly auth = inject(AuthStore);
  readonly id = input.required<string>();
  protected readonly resource = httpResource<Group>(() => `${this.api.url}/${this.id()}`);
  protected readonly current = computed(() =>
    this.resource.hasValue() ? this.resource.value() : undefined,
  );
  protected readonly allowed = computed(() => canManage(this.auth.user(), this.current()));
}
