import { expect, Page } from '@playwright/test';
import {
  ADMIN,
  checkLooks,
  createGroup,
  createMatch,
  createUser,
  linkFromMail,
  PASSWORD,
  patch,
  signIn,
  test,
  unique,
  uniqueEmail,
} from './support';

/** Fecha local para `<input type="datetime-local">`, dentro de dos horas. */
function inTwoHours(): string {
  const date = new Date(Date.now() + 2 * 3_600_000);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60_000).toISOString().slice(0, 16);
}

async function choose(page: Page, field: string, option: string): Promise<void> {
  await page.getByRole('combobox', { name: field }).click();
  await page.getByRole('option', { name: option }).click();
}

async function predict(page: Page, goals: Record<string, number>): Promise<void> {
  for (const [team, value] of Object.entries(goals)) {
    await page.getByLabel(`Goles de ${team}`).fill(String(value));
  }
  await page.getByRole('button', { name: 'Guardar pronóstico' }).click();
  await expect(page.getByText('Guardado', { exact: true })).toBeVisible();
}

test('del torneo nuevo a las posiciones en vivo, todo desde la interfaz', async ({
  page: admin,
  openPage,
  request,
}) => {
  test.setTimeout(120_000);
  const [local, visitor] = [unique('Leones'), unique('Tigres')];
  const [cup, groupName] = [unique('Copa'), unique('Barrio')];

  // El administrador prepara el torneo.
  await signIn(admin, ADMIN);
  for (const team of [local, visitor]) {
    await admin.goto('/admin/teams/new');
    await admin.getByLabel('Nombre').fill(team);
    await choose(admin, 'País', 'Guatemala');
    await admin.getByRole('button', { name: 'Crear equipo' }).click();
    await expect(admin).toHaveURL(/\/admin\/teams$/);
  }
  await admin.goto('/admin/tournaments/new');
  await admin.getByLabel('Nombre').fill(cup);
  await admin.getByRole('button', { name: 'Crear torneo' }).click();
  for (const team of [local, visitor]) {
    await admin.getByLabel('Inscribir equipo').fill(team);
    await admin.getByRole('option', { name: team }).click();
    await expect(admin.getByRole('listitem').filter({ hasText: team })).toBeVisible();
  }

  // Ana crea el grupo cuando todavía no hay partidos.
  const ana = await openPage();
  await signIn(ana, await createUser(request, 'Ana'));
  await ana.getByRole('link', { name: 'Crear grupo' }).click();
  await ana.getByLabel('Nombre del grupo').fill(groupName);
  await choose(ana, 'Torneo', cup);
  await ana.getByRole('button', { name: 'Crear grupo' }).click();
  await expect(ana.getByRole('heading', { name: groupName })).toBeVisible();
  await expect(ana.getByText('Este torneo aún no tiene partidos.')).toBeVisible();
  const code = await ana.locator('.code').innerText();
  const groupUrl = new URL(ana.url()).pathname.replace(/\/predictions$/, '');

  // Eva llega por el enlace, sin cuenta.
  const eva = await openPage();
  const email = uniqueEmail('eva');
  await eva.goto(`/groups/join?code=${code}`);
  await eva.getByRole('main').getByRole('link', { name: 'Crear cuenta' }).click();
  await eva.getByLabel('Nombre', { exact: true }).fill('Eva');
  await eva.getByLabel('Apellido', { exact: true }).fill('Ruiz');
  await eva.getByLabel('Correo', { exact: true }).fill(email);
  await eva.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await choose(eva, 'País', 'Guatemala');
  await eva.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(eva.getByRole('heading', { name: 'Revisa tu correo' })).toBeVisible();
  await eva.goto(await linkFromMail(request, email, 'Confirmación'));
  await eva.getByRole('button', { name: 'Confirmar correo' }).click();
  await expect(eva.getByRole('heading', { name: 'Correo confirmado' })).toBeVisible();
  await signIn(eva, { email, password: PASSWORD });
  await expect(eva.getByRole('heading', { name: groupName })).toBeVisible();
  await eva.getByRole('button', { name: 'Unirme', exact: true }).click();
  await expect(eva.getByText('debe activarte')).toBeVisible();

  // Se publica el partido: aparece en las dos pantallas abiertas.
  await admin.getByRole('tab', { name: 'Partidos' }).click();
  await admin.getByRole('link', { name: 'Crear partido' }).click();
  await admin.getByLabel('Fecha y hora').fill(inTwoHours());
  await choose(admin, 'Local', local);
  await choose(admin, 'Visitante', visitor);
  await admin.getByRole('button', { name: 'Crear partido' }).click();
  await expect(ana.getByLabel(`Goles de ${local}`)).toBeEnabled();
  await expect(eva.getByLabel(`Goles de ${local}`)).toBeDisabled();

  await ana.getByRole('tab', { name: 'Miembros' }).click();
  await ana.getByRole('switch', { name: 'Eva' }).click();
  await expect(eva.getByLabel(`Goles de ${local}`)).toBeEnabled();
  await ana.getByRole('tab', { name: 'Pronósticos' }).click();
  await predict(ana, { [local]: 0, [visitor]: 0 });
  await predict(eva, { [local]: 2, [visitor]: 1 });

  // Un visitante sin cuenta mira las posiciones.
  const guest = await openPage();
  await guest.goto(groupUrl);
  await expect(guest.getByText('Habrá posiciones cuando')).toBeVisible();
  await guest.waitForTimeout(1000);
  await ana.getByRole('tab', { name: 'Posiciones' }).click();

  await admin.getByRole('link', { name: 'Poner resultado' }).click();
  await admin.getByLabel(`Goles de ${local}`).fill('2');
  await admin.getByLabel(`Goles de ${visitor}`).fill('1');
  await admin.getByRole('button', { name: 'Cerrar partido' }).click();
  await admin.getByRole('dialog').getByRole('button', { name: 'Cerrar partido' }).click();

  // Nadie recarga.
  await expect(eva.getByText(`Final: ${local} 2 : 1 ${visitor}`)).toBeVisible();
  for (const page of [ana, guest]) {
    await expect(page.getByRole('row').nth(1)).toContainText(/1\s*Eva Ruiz\s*10/);
    await expect(page.getByRole('row').nth(2)).toContainText(/Ana Prueba.*0/);
  }
  await eva.getByRole('tab', { name: 'Resultados' }).click();
  await expect(eva.getByText('10 puntos en total')).toBeVisible();
});

test('en inglés, con sus textos y sin desbordes', async ({ openPage, request }) => {
  test.setTimeout(120_000);
  const { tournament, local, visitor, match } = await createMatch(request, 2 * 3_600_000);
  const user = await createUser(request);
  const group = await createGroup(request, user, tournament.id);
  const page = await openPage({ locale: 'en-US' });
  await page.goto('/login');
  await expect(page.locator('html')).toHaveAttribute('lang', 'en');
  await page.getByLabel('Email', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('link', { name: group.name }).click();
  await expect(page.getByText(/Closes in 1 h/)).toBeVisible();
  await page.getByRole('textbox').first().fill('1');
  await page.getByRole('textbox').last().fill('0');
  await checkLooks(page, 'en-predictions');
  await page.getByRole('button', { name: 'Save prediction' }).click();
  await expect(page.getByText('Saved', { exact: true })).toBeVisible();
  await patch(request, ADMIN, `/matches/${match.id}`, { goalsLocal: 1, goalsVisitor: 0 });
  await expect(page.getByText(`Final: ${local.name} 1 : 0 ${visitor.name}`)).toBeVisible();
  await page.getByRole('tab', { name: 'Results' }).click();
  await expect(page.getByText('10 points in total')).toBeVisible();
  await checkLooks(page, 'en-results');
  await page.getByRole('tab', { name: 'Standings' }).click();
  await expect(page.getByRole('row', { name: /\(you\)/ })).toBeVisible();
  await checkLooks(page, 'en-standings');
});
