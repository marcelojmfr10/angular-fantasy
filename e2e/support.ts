import { AxeBuilder } from '@axe-core/playwright';
import {
  APIRequestContext,
  BrowserContext,
  BrowserContextOptions,
  expect,
  Page,
  test as base,
} from '@playwright/test';

interface Fixtures {
  consoleErrors: string[];
  /** Otra persona: sesión y almacenamiento propios, con la misma vigilancia de la consola. */
  openPage: (options?: BrowserContextOptions) => Promise<Page>;
}

function watchConsole(context: BrowserContext, errors: string[]): void {
  context.on('weberror', (failure) => errors.push(String(failure.error())));
  context.on('console', (message) => {
    // Chrome anota así cada respuesta 4xx o 5xx, también las que la prueba provoca.
    const isHttp = message.text().startsWith('Failed to load resource');
    if (message.type() === 'error' && !isHttp) errors.push(message.text());
  });
}

/** `test` que además falla si la aplicación deja errores en la consola. */
export const test = base.extend<Fixtures>({
  consoleErrors: [
    async ({ context }, use) => {
      const errors: string[] = [];
      watchConsole(context, errors);
      await use(errors);
      expect(errors, 'errores en la consola').toEqual([]);
    },
    { auto: true },
  ],
  openPage: async ({ browser, consoleErrors }, use) => {
    const contexts: BrowserContext[] = [];
    await use(async (options) => {
      const context = await browser.newContext(options);
      contexts.push(context);
      watchConsole(context, consoleErrors);
      return context.newPage();
    });
    for (const context of contexts) await context.close();
  },
});

export const API = 'http://localhost:3001/api';
const MAILPIT = 'http://localhost:8025/api/v1';
export const PASSWORD = 'Secreta#2026';

export const uniqueEmail = (name: string) =>
  `${name}-${Date.now()}-${Math.floor(Math.random() * 1e6)}@fantasy.test`;

/** Ruta del enlace del último correo cuyo asunto contiene `subject`. */
export async function linkFromMail(
  request: APIRequestContext,
  to: string,
  subject: string,
): Promise<string> {
  let link: string | undefined;
  await expect(async () => {
    const query = encodeURIComponent(`to:"${to}" subject:"${subject}"`);
    const found = await (await request.get(`${MAILPIT}/search?query=${query}`)).json();
    expect(found.messages.length).toBeGreaterThan(0);
    const mail = await (await request.get(`${MAILPIT}/message/${found.messages[0].ID}`)).json();
    link = /http:\/\/localhost:4201(\/[^"'\s<>)]+)/.exec(mail.HTML || mail.Text)?.[1];
    expect(link).toBeTruthy();
  }).toPass({ timeout: 10_000 });
  return link!.replaceAll('&amp;', '&').replaceAll('&#x3D;', '=');
}

/** Cuenta confirmada, creada por la API. */
export async function createUser(request: APIRequestContext, name = 'Ana') {
  const email = uniqueEmail(name.toLowerCase());
  const created = await request.post(`${API}/auth/register`, {
    data: { email, password: PASSWORD, firstName: name, lastName: 'Prueba', countryId: 1 },
  });
  expect(created.ok()).toBe(true);
  const path = await linkFromMail(request, email, 'Confirmación');
  const token = new URL(path, 'http://x').searchParams.get('token');
  const confirmed = await request.post(`${API}/auth/confirm-email`, { data: { token } });
  expect(confirmed.ok()).toBe(true);
  return { id: (await created.json()).id as string, email, password: PASSWORD, name };
}

export async function signIn(page: Page, user: { email: string; password: string }) {
  await page.goto('/login');
  await page.getByLabel('Correo', { exact: true }).fill(user.email);
  await page.getByLabel('Contraseña', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.getByRole('button', { name: 'Tu cuenta' })).toBeVisible();
}

/** Sin errores de axe ni desborde horizontal, en los dos temas y en móvil y escritorio. */
export async function checkLooks(page: Page, name: string) {
  const original = page.viewportSize()!;
  for (const colorScheme of ['light', 'dark'] as const) {
    for (const width of [320, 1280]) {
      await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' });
      await page.setViewportSize({ width, height: 800 });
      // El cambio de tema dispara transiciones: medir solo con los colores finales.
      await page.evaluate(async () => {
        await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
        await Promise.allSettled(document.getAnimations().map((animation) => animation.finished));
      });
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
      );
      expect(overflow, `${name} ${width}px`).toBe(0);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(
        violations.map((v) => [v.id, v.nodes.map((n) => [n.html, n.failureSummary])]),
        `${name} ${colorScheme} ${width}px`,
      ).toEqual([]);
      if (process.env['SHOTS']) {
        await page.screenshot({
          path: `${process.env['SHOTS']}/${name}-${colorScheme}-${width}.png`,
          fullPage: true,
        });
      }
    }
  }
  await page.setViewportSize(original);
}

async function signInByApi(request: APIRequestContext, user: { email: string; password: string }) {
  const { email, password } = user;
  const response = await request.post(`${API}/auth/login`, { data: { email, password } });
  expect(response.ok()).toBe(true);
  return { Authorization: `Bearer ${(await response.json()).accessToken}` };
}

/** Administrador que crea `npm run e2e:api`. */
export const ADMIN = { email: 'admin@fantasy.test', password: 'Admin#2026' };

/** Escribe en la API como `user`; devuelve el registro. */
export async function send(
  method: 'GET' | 'POST' | 'PATCH',
  request: APIRequestContext,
  user: { email: string; password: string },
  path: string,
  data?: object,
) {
  const headers = await signInByApi(request, user);
  const response = await request.fetch(`${API}${path}`, { method, headers, data });
  expect(response.ok(), `${path}: ${await response.text()}`).toBe(true);
  return response.json();
}

type Args = Parameters<typeof send> extends [unknown, ...infer Rest] ? Rest : never;
export const post = (...args: Args) => send('POST', ...args);
export const patch = (...args: Args) => send('PATCH', ...args);

export const unique = (name: string) => `${name} ${Math.random().toString(36).slice(2, 8)}`;

export const createTournament = (
  request: APIRequestContext,
): Promise<{ id: number; name: string }> =>
  post(request, ADMIN, '/tournaments', { name: unique('Copa') });

/** Torneo con dos equipos y un partido que empieza dentro de `startsInMs`. */
export async function createMatch(request: APIRequestContext, startsInMs: number) {
  const tournament = await createTournament(request);
  const teams: { id: number; name: string }[] = [];
  for (const name of ['Leones', 'Tigres']) {
    const team = await post(request, ADMIN, '/teams', { name: unique(name), countryId: 1 });
    await post(request, ADMIN, `/tournaments/${tournament.id}/teams`, { teamId: team.id });
    teams.push(team);
  }
  const [local, visitor] = teams;
  const match = await post(request, ADMIN, `/tournaments/${tournament.id}/matches`, {
    date: new Date(Date.now() + startsInMs).toISOString(),
    localId: local.id,
    visitorId: visitor.id,
  });
  return { tournament, local, visitor, match: match as { id: number } };
}

/** Grupo de `owner` en el torneo, con `others` como miembros activos. */
export async function createGroup(
  request: APIRequestContext,
  owner: { email: string; password: string },
  tournamentId: number,
  others: { id: string }[] = [],
): Promise<{ id: number; name: string; code: string }> {
  const group = await post(request, owner, '/groups', { name: unique('Grupo'), tournamentId });
  for (const { id } of others)
    await post(request, owner, `/groups/${group.id}/members`, { userId: id });
  return group;
}
