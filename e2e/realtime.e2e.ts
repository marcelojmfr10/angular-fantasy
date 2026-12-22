import { expect, Page } from '@playwright/test';
import {
  ADMIN,
  checkLooks,
  createGroup,
  createMatch,
  createUser,
  patch,
  post,
  signIn,
  test,
} from './support';

const HOUR = 3_600_000;
const FINAL = { goalsLocal: 2, goalsVisitor: 1 };

/** Espera la suscripción: desde aquí, un cambio ajeno debe llegar solo. */
async function subscribed(page: Page): Promise<void> {
  const socket = await page.waitForEvent('websocket', (ws) => ws.url().includes('socket.io'));
  await socket.waitForEvent('framereceived', ({ payload }) =>
    /^43\/realtime,\d+\[\{"ok":true\}\]/.test(String(payload)),
  );
}

test('un resultado llega solo a posiciones y pronósticos', async ({ page, context, request }) => {
  const { tournament, local, visitor, match } = await createMatch(request, HOUR);
  const user = await createUser(request);
  const group = await createGroup(request, user, tournament.id);
  await signIn(page, user);
  const ready = subscribed(page);
  await page.goto(`/groups/${group.id}`);
  await page.getByLabel(`Goles de ${local.name}`).fill('2');
  await page.getByLabel(`Goles de ${visitor.name}`).fill('1');
  await page.getByRole('button', { name: 'Guardar pronóstico' }).click();
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible();
  await ready;

  const standings = await context.newPage();
  const standingsReady = subscribed(standings);
  await standings.goto(`/groups/${group.id}/positions`);
  await expect(standings.getByText('Habrá posiciones cuando')).toBeVisible();
  await standingsReady;

  await patch(request, ADMIN, `/matches/${match.id}`, FINAL);
  await expect(page.getByText(`Final: ${local.name} 2 : 1 ${visitor.name}`)).toBeVisible();
  await expect(page.getByText('No quedan partidos por jugar.')).toBeVisible();
  await expect(standings.getByRole('row', { name: /Ana Prueba/ })).toContainText('10');
});

test('activación, miembros y grupos nuevos llegan solos', async ({ page, browser, request }) => {
  const { tournament, local } = await createMatch(request, HOUR);
  const [owner, guest] = [await createUser(request, 'Dora'), await createUser(request, 'Iván')];
  const group = await createGroup(request, owner, tournament.id);

  await signIn(page, guest);
  await expect(page.getByRole('heading', { name: 'Mis grupos' })).toBeVisible();
  // Da tiempo a entrar en la sala del usuario, que no tiene confirmación.
  await page.waitForTimeout(1000);
  await post(request, ADMIN, `/groups/${group.id}/members`, {
    userId: guest.id,
    isActive: false,
  });
  const link = page.getByRole('link', { name: group.name });
  await expect(link).toBeVisible();
  await link.click();
  await expect(page.getByLabel(`Goles de ${local.name}`)).toBeDisabled();

  const ownerPage = await (await browser.newContext()).newPage();
  await signIn(ownerPage, owner);
  await ownerPage.goto(`/groups/${group.id}/members`);
  await ownerPage.getByRole('switch', { name: 'Iván' }).click();
  await expect(page.getByLabel(`Goles de ${local.name}`)).toBeEnabled();
  await expect(page.getByText('debe activarte')).toHaveCount(0);

  // Y al revés: el dueño ve entrar a otra persona.
  const third = await createUser(request, 'Leo');
  await post(request, third, '/groups/join', { code: group.code });
  await expect(ownerPage.getByRole('switch', { name: 'Leo' })).toBeVisible();
});

test('un corte se avisa, conserva lo escrito y se recupera', async ({ page, request }) => {
  test.slow();
  const { tournament, local, visitor, match } = await createMatch(request, HOUR);
  const user = await createUser(request);
  const group = await createGroup(request, user, tournament.id);
  await signIn(page, user);

  let down = false;
  const cuts: (() => void)[] = [];
  await page.routeWebSocket(/socket\.io/, (ws) => {
    if (down) return void ws.close();
    ws.connectToServer();
    cuts.push(() => void ws.close());
  });
  await page.route(/localhost:3001/, (route) => (down ? route.abort() : route.continue()));

  await page.goto(`/groups/${group.id}`);
  await page.getByLabel(`Goles de ${local.name}`).fill('3');
  await page.waitForTimeout(500);
  down = true;
  cuts.forEach((cut) => cut());
  await expect(page.getByText('Sin conexión. Reintentando')).toBeVisible();
  await checkLooks(page, 'offline');
  await expect(page.getByLabel(`Goles de ${local.name}`)).toHaveValue('3');

  // Durante el corte cambia la hora del partido.
  const date = new Date(Date.now() + 5 * 24 * HOUR).toISOString();
  await expect(page.getByText(/Cierra en/)).toBeVisible();
  await patch(request, ADMIN, `/matches/${match.id}`, { date });
  down = false;
  await expect(page.getByText('Sin conexión. Reintentando')).toHaveCount(0, { timeout: 15_000 });
  await expect(page.getByText(/Cierra en/)).toHaveCount(0);
  await expect(page.getByLabel(`Goles de ${local.name}`)).toHaveValue('3');
  await page.getByLabel(`Goles de ${visitor.name}`).fill('0');
  await page.getByRole('button', { name: 'Guardar pronóstico' }).click();
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible();
});
