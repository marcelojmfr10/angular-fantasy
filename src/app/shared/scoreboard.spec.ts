import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import es from '../../i18n/es.json';
import { parseGoals, Scoreboard } from './scoreboard';

async function render(inputs: Record<string, unknown> = {}) {
  TestBed.configureTestingModule({
    imports: [
      TranslocoTestingModule.forRoot({
        langs: { es },
        translocoConfig: { availableLangs: ['es'], defaultLang: 'es' },
        preloadLangs: true,
      }),
    ],
  });
  const fixture = TestBed.createComponent(Scoreboard);
  const all = { localName: 'Guatemala', visitorName: 'Panamá', ...inputs };
  for (const [name, value] of Object.entries(all)) fixture.componentRef.setInput(name, value);
  await fixture.whenStable();
  const element = fixture.nativeElement as HTMLElement;
  const button = (label: string) =>
    element.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  return { fixture, element, button };
}

describe('Scoreboard', () => {
  it('announces the result with the team names', async () => {
    const { element } = await render({ local: 2, visitor: 0 });
    const text = element.querySelector('.visually-hidden')?.textContent?.replace(/\s+/g, ' ');
    expect(text?.trim()).toBe('Guatemala 2, Panamá 0');
  });

  it('starts at 0 from an empty prediction and does not go below', async () => {
    const { fixture, button } = await render({ editable: true });
    expect(button('Quitar un gol a Guatemala').disabled).toBe(true);
    button('Sumar un gol a Guatemala').click();
    await fixture.whenStable();
    expect(fixture.componentInstance.local()).toBe(0);
    expect(button('Quitar un gol a Guatemala').disabled).toBe(true);
    expect(fixture.componentInstance.visitor()).toBeNull();
  });

  it('accepts typing and clearing', async () => {
    const { fixture, element } = await render({ editable: true });
    const field = element.querySelectorAll('input')[1];
    field.value = '3x';
    field.dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.visitor()).toBe(3);
    expect(field.value).toBe('3');
    field.value = '';
    field.dispatchEvent(new Event('input'));
    expect(fixture.componentInstance.visitor()).toBeNull();
  });

  it.each([
    ['', null],
    ['07', 7],
    ['-1', 1],
    ['123', 12],
    ['abc', null],
  ])('parseGoals(%j) is %j', (text, goals) => expect(parseGoals(text)).toBe(goals));
});
