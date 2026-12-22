import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Paged } from './paged';

function setup(startAtEnd = false) {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting()],
  });
  const url = signal<string | undefined>('/things');
  const list = TestBed.runInInjectionContext(() => new Paged<string>(url, 2, startAtEnd));
  const backend = TestBed.inject(HttpTestingController);
  const reply = async (address: string, data: string[], page = 1, total = 5) => {
    TestBed.tick();
    backend
      .expectOne((request) => request.urlWithParams === address)
      .flush({ data, meta: { total, page, limit: 2, pages: Math.ceil(total / 2) } });
    // `whenStable` esperaría también a la petición que pueda lanzar esta respuesta.
    await Promise.resolve();
    TestBed.tick();
  };
  return { url, list, reply };
}

describe('Paged', () => {
  it('keeps the previous page while the next one loads', async () => {
    const { list, reply } = setup();
    await reply('/things?page=1&limit=2', ['a', 'b']);
    list.page.set(2);
    TestBed.tick();
    expect(list.loading()).toBe(true);
    expect(list.items()).toEqual(['a', 'b']);
    await reply('/things?page=2&limit=2', ['c', 'd'], 2);
    expect(list.items()).toEqual(['c', 'd']);
  });

  it('reloads quietly, also when asked during the first load', async () => {
    const { list, reply } = setup();
    TestBed.tick();
    list.reload();
    await reply('/things?page=1&limit=2', ['a']);
    expect(list.items()).toEqual(['a']);
    expect(list.loading()).toBe(false);
    await reply('/things?page=1&limit=2', ['b']);
    expect(list.items()).toEqual(['b']);
  });

  it('goes back to the first page when searching', async () => {
    const { list, reply } = setup();
    await reply('/things?page=1&limit=2', ['a', 'b']);
    list.page.set(2);
    await reply('/things?page=2&limit=2', ['c'], 2);
    list.filter.set(' x ');
    await reply('/things?page=1&limit=2&filter=x', ['x'], 1, 1);
    expect(list.items()).toEqual(['x']);
  });

  it('does not show data from another address', async () => {
    const { url, list, reply } = setup();
    await reply('/things?page=1&limit=2', ['a']);
    url.set('/others');
    TestBed.tick();
    expect(list.items()).toEqual([]);
    await reply('/others?page=1&limit=2', ['o'], 1, 1);
  });

  it('can start at the last page, also after a search', async () => {
    const { list, reply } = setup(true);
    await reply('/things?page=1&limit=2', ['a', 'b']);
    await reply('/things?page=3&limit=2', ['e'], 3);
    expect(list.items()).toEqual(['e']);
    list.page.set(2);
    await reply('/things?page=2&limit=2', ['c', 'd'], 2);
    expect(list.page()).toBe(2);
    list.filter.set('x');
    await reply('/things?page=1&limit=2&filter=x', ['x'], 1, 3);
    await reply('/things?page=2&limit=2&filter=x', ['y'], 2, 3);
    expect(list.items()).toEqual(['y']);
  });

  it('steps back when the current page no longer exists', async () => {
    const { list, reply } = setup();
    await reply('/things?page=1&limit=2', ['a', 'b'], 1, 3);
    list.page.set(2);
    await reply('/things?page=2&limit=2', [], 2, 2);
    await reply('/things?page=1&limit=2', ['a', 'b'], 1, 2);
    expect(list.page()).toBe(1);
  });
});
