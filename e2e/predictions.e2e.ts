import { APIRequestContext, expect } from '@playwright/test';
import {
  ADMIN,
  checkLooks,
  createGroup,
  createMatch,
  createTournament,
  createUser,
  patch,
  send,
  signIn,
  test,
} from './support';

const MINUTE = 60_000;

/** Partido terminado 2 : 1; Ana lo acertó y Leo no pronosticó. */
async function playedMatch(request: APIRequestContext) {
  const { tournament, match } = await createMatch(request, 52 * MINUTE);
  const [ana, leo] = [await createUser(request, 'Ana'), await createUser(request, 'Leo')];
  const group = await createGroup(request, ana, tournament.id, [leo]);
  const score = { goalsLocal: 2, goalsVisitor: 1 };
  const mine = await send('GET', request, ana, `/groups/${group.id}/predictions/me`);
  await patch(request, ana, `/predictions/${mine.data[0].id}`, score);
  await patch(request, ADMIN, `/matches/${match.id}`, score);
  return { ana, group };
}

test('pronosticar', async ({ page, request }) => {
  const { tournament, local, visitor, match } = await createMatch(request, 52 * MINUTE);
  const ana = await createUser(request);
  const group = await createGroup(request, ana, tournament.id);

  await signIn(page, ana);
  await page.getByRole('link', { name: group.name }).click();
  await expect(page).toHaveURL(new RegExp(`/groups/${group.id}/predictions$`));
  await expect(page.getByText(/Cierra en 4[12] min/)).toBeVisible();
  const localGoals = page.getByLabel(`Goles de ${local.name}`);
  const visitorGoals = page.getByLabel(`Goles de ${visitor.name}`);

  // Con un solo marcador no se puede guardar.
  await localGoals.fill('2');
  await expect(page.getByText('Completa los dos marcadores')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Guardar pronóstico' })).toHaveCount(0);
  await page.getByRole('button', { name: `Sumar un gol a ${visitor.name}` }).click();
  await page.getByRole('button', { name: `Sumar un gol a ${visitor.name}` }).click();
  await checkLooks(page, 'predictions');

  // Salir con cambios pide confirmación.
  await page.getByRole('tab', { name: 'Posiciones' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Cancelar' }).click();
  await expect(visitorGoals).toHaveValue('1');

  await page.getByRole('button', { name: 'Guardar pronóstico' }).click();
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible();
  await page.reload();
  await expect(localGoals).toHaveValue('2');
  await expect(visitorGoals).toHaveValue('1');

  // Los de los demás no se ven todavía.
  await page.goto(`/groups/${group.id}/matches/${match.id}`);
  await expect(page.getByText('se ven 10 minutos antes')).toBeVisible();
});

test('ver los puntos, las posiciones y lo que pronosticaron los demás', async ({
  page,
  request,
}) => {
  const { ana, group } = await playedMatch(request);
  await signIn(page, ana);
  await page.goto(`/groups/${group.id}/predictions`);
  await expect(page.getByText('No quedan partidos por jugar.')).toBeVisible();
  await page.getByRole('link', { name: 'Ver resultados' }).click();
  await expect(page.getByText('10 puntos en total')).toBeVisible();
  await expect(page.getByText('Tu pronóstico: 2 : 1')).toBeVisible();
  await checkLooks(page, 'balance');

  await page.getByRole('link', { name: 'Ver los del grupo' }).click();
  await expect(page.getByRole('listitem').filter({ hasText: 'Ana' })).toContainText('2 : 1');
  await expect(page.getByRole('listitem').filter({ hasText: 'Leo' })).toContainText(
    'Sin pronóstico',
  );
  await checkLooks(page, 'match-predictions');

  await page.getByRole('link', { name: 'Volver al grupo' }).click();
  await page.getByRole('tab', { name: 'Posiciones' }).click();
  await expect(page.getByRole('row', { name: /Ana Prueba \(tú\)/ })).toContainText('10');
  await checkLooks(page, 'positions');
});

test('un visitante sin cuenta ve las posiciones y nada más', async ({ page, request }) => {
  const { group } = await playedMatch(request);
  await page.goto('/');
  await page.getByLabel('Buscar grupo').fill(group.name);
  await page.getByRole('link', { name: group.name }).click();
  await expect(page).toHaveURL(/\/positions$/);
  await expect(page.getByRole('row', { name: /Ana Prueba/ })).toContainText('10');
  await expect(page.getByRole('tab')).toHaveCount(1);
  await expect(page.getByText('Copiar enlace')).toHaveCount(0);
});

test('al vencer el plazo se bloquea solo', async ({ page, request }) => {
  const { tournament, local, match } = await createMatch(request, 60 * MINUTE);
  const user = await createUser(request);
  const group = await createGroup(request, user, tournament.id);
  await signIn(page, user);
  await patch(request, ADMIN, `/matches/${match.id}`, {
    date: new Date(Date.now() + 10 * MINUTE + 8000).toISOString(),
  });
  await page.goto(`/groups/${group.id}`);
  await expect(page.getByLabel(`Goles de ${local.name}`)).toBeEditable();
  await expect(page.getByText('Esperando resultado')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByLabel(`Goles de ${local.name}`)).toHaveCount(0);
  await checkLooks(page, 'waiting');
  await page.getByRole('link', { name: 'Ver los del grupo' }).click();
  await expect(page.getByText('Sin pronóstico')).toBeVisible();
});

test('si la API rechaza el pronóstico, se explica y se actualiza', async ({ page, request }) => {
  const { tournament, local, visitor, match } = await createMatch(request, 60 * MINUTE);
  const user = await createUser(request);
  const group = await createGroup(request, user, tournament.id);
  await signIn(page, user);
  await page.goto(`/groups/${group.id}`);
  await page.getByLabel(`Goles de ${local.name}`).fill('1');
  await page.getByLabel(`Goles de ${visitor.name}`).fill('1');
  await patch(request, ADMIN, `/matches/${match.id}`, {
    date: new Date(Date.now() + 5 * MINUTE).toISOString(),
  });
  await page.getByRole('button', { name: 'Guardar pronóstico' }).click();
  await expect(page.getByText('Este partido ya no admite pronósticos.')).toBeVisible();
  await expect(page.getByText('No pronosticaste este partido')).toBeVisible();
});

test('miembro por activar, persona ajena y torneo sin partidos', async ({ page, request }) => {
  const { tournament, local } = await createMatch(request, 60 * MINUTE);
  const [owner, guest] = [await createUser(request, 'Dora'), await createUser(request, 'Iván')];
  const group = await createGroup(request, owner, tournament.id);
  await signIn(page, guest);

  await page.goto(`/groups/${group.id}`);
  await expect(page).toHaveURL(/\/positions$/);
  await expect(page.getByRole('tab', { name: 'Pronósticos' })).toHaveCount(0);

  await page.goto(`/groups/join?code=${group.code}`);
  await page.getByRole('button', { name: 'Unirme', exact: true }).click();
  await expect(page.getByText('Dora Prueba debe activarte')).toBeVisible();
  await expect(page.getByLabel(`Goles de ${local.name}`)).toBeDisabled();

  const empty = await createGroup(request, guest, (await createTournament(request)).id);
  await page.goto(`/groups/${empty.id}`);
  await expect(page.getByText('Este torneo aún no tiene partidos.')).toBeVisible();
  await page.getByRole('tab', { name: 'Posiciones' }).click();
  await expect(page.getByText('Habrá posiciones cuando')).toBeVisible();
});

test('volver al marcador anterior durante el guardado no se pierde', async ({ page, request }) => {
  const { tournament, local, visitor } = await createMatch(request, 60 * MINUTE);
  const user = await createUser(request);
  const group = await createGroup(request, user, tournament.id);
  await signIn(page, user);
  await page.goto(`/groups/${group.id}`);
  const goals = page.getByLabel(`Goles de ${local.name}`);
  await goals.fill('1');
  await page.getByLabel(`Goles de ${visitor.name}`).fill('0');
  await page.getByRole('button', { name: 'Guardar pronóstico' }).click();
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible();

  let release = () => {};
  const held = new Promise<void>((done) => (release = done));
  await page.route(/\/predictions\/\d+$/, async (route) => {
    await held;
    await route.continue();
  });
  await goals.fill('2');
  await page.getByRole('button', { name: 'Guardar pronóstico' }).click();
  await goals.fill('1');
  release();
  await expect(page.getByRole('button', { name: 'Guardar pronóstico' })).toBeEnabled();
  await expect(goals).toHaveValue('1');
});
