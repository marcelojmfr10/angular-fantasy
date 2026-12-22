import { signal } from '@angular/core';
import { followSource } from './follow-source';

describe('followSource', () => {
  it('updates untouched fields and keeps edited ones', () => {
    const source = signal({ name: 'Ana', phone: '1' });
    const model = followSource(source);
    model.update((value) => ({ ...value, name: 'Eva' }));
    source.set({ name: 'Ana', phone: '2' });
    expect(model()).toEqual({ name: 'Eva', phone: '2' });
  });

  it('follows the source again once the edit is saved', () => {
    const source = signal({ goals: 1 });
    const model = followSource(source);
    model.set({ goals: 2 });
    source.set({ goals: 2 });
    expect(model()).toEqual({ goals: 2 });
    source.set({ goals: 3 });
    expect(model()).toEqual({ goals: 3 });
  });
});
