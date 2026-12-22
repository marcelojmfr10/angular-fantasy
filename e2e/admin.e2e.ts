import { expect, Page } from '@playwright/test';
import {
  ADMIN,
  checkLooks,
  createGroup,
  createMatch,
  createUser,
  patch,
  post,
  send,
  signIn,
  test,
  unique,
} from './support';

const HOUR = 3_600_000;
const accept = (page: Page, name: string) =>
  page.getByRole('dialog').getByRole('button', { name, exact: true }).click();

test('países y equipos: crear, repetir, editar y eliminar', async ({ page }) => {
  const [country, team] = [unique('País'), unique('Equipo')];
  await signIn(page, ADMIN);
  await page.getByRole('button', { name: 'Tu cuenta' }).click();
  await page.getByRole('menuitem', { name: 'Administración' }).click();
  await expect(page).toHaveURL(/\/admin\/tournaments$/);

  await page.getByRole('tab', { name: 'Países' }).click();
  await page.getByRole('link', { name: 'Crear país' }).click();
  await page.getByLabel('Nombre').fill(country);
  await page.getByRole('button', { name: 'Crear país' }).click();
  await expect(page).toHaveURL(/\/admin\/countries$/);

  await page.getByRole('link', { name: 'Crear país' }).click();
  await page.getByLabel('Nombre').fill(country);
  await page.getByRole('button', { name: 'Crear país' }).click();
  await expect(page.getByText('Ya existe un país con ese nombre.')).toBeVisible();

  await page.goto('/admin/teams/new');
  await page.getByLabel('Nombre').fill(team);
  await page.getByRole('combobox', { name: 'País' }).click();
  await page.getByRole('option', { name: country }).click();
  await checkLooks(page, 'team-form');
  await page.getByRole('button', { name: 'Crear equipo' }).click();
  await expect(page).toHaveURL(/\/admin\/teams$/);

  // Un país con equipos no se elimina.
  await page.getByRole('tab', { name: 'Países' }).click();
  await page.getByLabel('Buscar país').fill(country);
  await page.getByRole('link', { name: country }).click();
  await page.getByRole('button', { name: 'Eliminar país' }).click();
  await accept(page, 'Eliminar país');
  await expect(page.getByText('No se puede eliminar porque tiene datos')).toBeVisible();

  await page.goto('/admin/teams');
  await page.getByLabel('Buscar equipo').fill(team);
  await page.getByRole('link', { name: team }).click();
  await page.getByLabel('Nombre').fill(`${team} B`);
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await page.getByLabel('Buscar equipo').fill(team);
  await page.getByRole('link', { name: `${team} B` }).click();
  await page.getByRole('button', { name: 'Eliminar equipo' }).click();
  await accept(page, 'Eliminar equipo');
  await expect(page.getByText(`${team} B se eliminó`)).toBeVisible();
});

test('torneo: crear, inscribir equipos y publicar un partido', async ({ page, request }) => {
  const teams = [unique('Leones'), unique('Tigres')];
  for (const name of teams) await post(request, ADMIN, '/teams', { name, countryId: 1 });
  const tournament = unique('Copa');
  await signIn(page, ADMIN);
  await page.goto('/admin/tournaments/new');
  await page.getByLabel('Nombre').fill(tournament);
  await page.getByRole('button', { name: 'Crear torneo' }).click();
  await expect(page.getByRole('heading', { name: tournament })).toBeVisible();
  await expect(page).toHaveURL(/\/teams$/);

  for (const name of teams) {
    await page.getByLabel('Inscribir equipo').fill(name);
    await page.getByRole('option', { name }).click();
    await expect(page.getByRole('listitem').filter({ hasText: name })).toBeVisible();
  }
  await page.getByLabel('Inscribir equipo').fill(teams[0]);
  await page.getByRole('option', { name: teams[0] }).click();
  await expect(page.getByText('Este equipo ya está inscrito.')).toBeVisible();
  await checkLooks(page, 'tournament-teams');

  await page.getByRole('tab', { name: 'Partidos' }).click();
  await page.getByRole('link', { name: 'Crear partido' }).click();
  // Borrar una parte de la fecha la deja incompleta.
  await page.getByLabel('Fecha y hora').fill('2031-06-14T19:30');
  await page.getByLabel('Fecha y hora').press('Backspace');
  await page.getByRole('combobox', { name: 'Local' }).focus();
  await expect(page.getByText('Completa la fecha y la hora')).toBeVisible();
  await page.getByLabel('Fecha y hora').fill('2031-06-14T19:30');
  for (const field of ['Local', 'Visitante']) {
    await page.getByRole('combobox', { name: field }).click();
    await page.getByRole('option', { name: teams[0] }).click();
  }
  await page.getByRole('button', { name: 'Crear partido' }).click();
  await expect(page.getByText('Elige un equipo distinto del local')).toBeVisible();
  await checkLooks(page, 'match-form');
  await page.getByRole('combobox', { name: 'Visitante' }).click();
  await page.getByRole('option', { name: teams[1] }).click();
  await page.getByRole('button', { name: 'Crear partido' }).click();
  await expect(page.getByText(/14 de junio.*, (7:30|19:30)/)).toBeVisible();
  await checkLooks(page, 'tournament-matches');
});

test('resultado: cerrar, corregir y reabrir', async ({ page, request }) => {
  const { tournament, local, visitor, match } = await createMatch(request, HOUR);
  const user = await createUser(request);
  const group = await createGroup(request, user, tournament.id);
  const mine = `/groups/${group.id}/predictions/me`;
  const { data } = await send('GET', request, user, mine);
  await patch(request, user, `/predictions/${data[0].id}`, { goalsLocal: 2, goalsVisitor: 1 });
  const points = async () => (await send('GET', request, user, mine)).data[0].points;

  await signIn(page, ADMIN);
  await page.goto(`/admin/matches/${match.id}`);
  const close = page.getByRole('button', { name: 'Cerrar partido' });
  await expect(close).toBeDisabled();
  await page.getByLabel(`Goles de ${local.name}`).fill('2');
  await page.getByLabel(`Goles de ${visitor.name}`).fill('0');
  await checkLooks(page, 'match-page');
  await close.click();
  await expect(page.getByRole('dialog')).toContainText('Este partido aún no empieza.');
  await accept(page, 'Cerrar partido');
  await expect(page.getByText('Partido cerrado', { exact: true })).toBeVisible();
  expect(await points()).toBe(0);

  await page.getByLabel(`Goles de ${visitor.name}`).fill('1');
  await page.getByRole('button', { name: 'Corregir resultado' }).click();
  await accept(page, 'Corregir resultado');
  await expect(page.getByText('Resultado corregido')).toBeVisible();
  expect(await points()).toBe(10);

  await page.getByRole('button', { name: 'Reabrir partido' }).click();
  await accept(page, 'Reabrir partido');
  await expect(page.getByText('Partido reabierto')).toBeVisible();
  expect(await points()).toBeNull();

  // Guardar la fecha conserva un resultado a medio escribir.
  await page.getByLabel(`Goles de ${local.name}`).fill('4');
  await page.getByLabel('Fecha y hora').fill('2031-06-14T19:30');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByText(/14 de junio/)).toBeVisible();
  await expect(page.getByLabel(`Goles de ${local.name}`)).toHaveValue('4');

  await page.getByRole('button', { name: 'Eliminar partido' }).click();
  await accept(page, 'Eliminar partido');
  await expect(page.getByText('Ya hay pronósticos para este partido.')).toBeVisible();
});

test('solo un ADMIN entra; ve torneos y usuarios', async ({ page, request }) => {
  const user = await createUser(request, 'Zoe');
  await signIn(page, user);
  await page.getByRole('button', { name: 'Tu cuenta' }).click();
  await expect(page.getByRole('menuitem', { name: 'Perfil' })).toBeVisible();
  await expect(page.getByRole('menuitem', { name: 'Administración' })).toHaveCount(0);
  await page.goto('/admin/users');
  await expect(page.getByRole('heading', { name: 'Mis grupos' })).toBeVisible();

  await page.evaluate(() => localStorage.removeItem('fantasy.session'));
  await signIn(page, ADMIN);
  await page.goto('/admin/users');
  await page.getByLabel('Buscar usuario').fill(user.email);
  await expect(page.getByRole('listitem')).toHaveCount(1);
  await expect(page.getByRole('listitem')).toContainText(user.email);
  await checkLooks(page, 'users');
  // Borrar la búsqueda no quita el campo ni el foco.
  await page.getByLabel('Buscar usuario').press('Control+A');
  await page.getByLabel('Buscar usuario').press('Delete');
  await expect(page.getByRole('listitem').nth(5)).toBeVisible();
  await expect(page.getByLabel('Buscar usuario')).toBeFocused();
  await page.getByRole('tab', { name: 'Torneos' }).click();
  await expect(page.getByRole('link', { name: 'Crear torneo' })).toBeVisible();
  await checkLooks(page, 'tournaments');
});
