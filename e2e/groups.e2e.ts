import { expect } from '@playwright/test';
import {
  ADMIN,
  checkLooks,
  createTournament,
  createUser,
  linkFromMail,
  PASSWORD,
  post,
  signIn,
  unique,
  uniqueEmail,
  test,
} from './support';

test('crear, editar y eliminar un grupo', async ({ page, request }) => {
  const [tournament, user] = [await createTournament(request), await createUser(request)];
  const name = unique('Barrio');
  await signIn(page, user);
  await expect(page.getByText('Aún no estás en ningún grupo')).toBeVisible();
  await checkLooks(page, 'groups-empty');

  await page.getByRole('link', { name: 'Crear grupo' }).click();
  await page.getByLabel('Nombre del grupo').fill(name);
  await page.getByLabel('Torneo').click();
  await page.getByRole('option', { name: tournament.name }).click();
  await page.getByLabel('Reglas o notas').fill('Inscripción $10.\nPrimer puesto 70%.');
  await checkLooks(page, 'group-form');
  await page.getByRole('button', { name: 'Crear grupo' }).click();

  await expect(page.getByRole('heading', { name })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Copiar enlace de invitación' })).toBeVisible();
  await page.getByRole('tab', { name: 'Miembros' }).click();
  await expect(page.getByText('Administra el grupo')).toBeVisible();
  await checkLooks(page, 'group-page');

  await page.getByRole('link', { name: 'Editar grupo' }).click();
  await page.getByLabel('Nombre del grupo').fill(`${name} 2`);
  await page.getByRole('switch', { name: 'Grupo abierto' }).click();
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByRole('heading', { name: `${name} 2` })).toBeVisible();
  await expect(page.getByText('Este grupo está cerrado')).toBeVisible();
  await expect(page.getByText('Primer puesto 70%.')).toBeVisible();

  await page.getByRole('link', { name: 'Editar grupo' }).click();
  await page.getByRole('button', { name: 'Eliminar grupo' }).click();
  await checkLooks(page, 'confirm');
  await page.getByRole('dialog').getByRole('button', { name: 'Eliminar grupo' }).click();
  await expect(page.getByText('Aún no estás en ningún grupo')).toBeVisible();
});

test('imagen: rechaza archivos inválidos y explica si no hay almacenamiento', async ({
  page,
  request,
}) => {
  const [tournament, user] = [await createTournament(request), await createUser(request)];
  await signIn(page, user);
  await page.goto('/groups/new');
  const picker = page.locator('input[type=file]');
  await picker.setInputFiles({ name: 'a.txt', mimeType: 'text/plain', buffer: Buffer.from('x') });
  await expect(page.getByText('Elige una imagen JPG, PNG o WebP.')).toBeVisible();

  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
    'base64',
  );
  await picker.setInputFiles({ name: 'logo.png', mimeType: 'image/png', buffer: png });
  await expect(page.getByText('logo.png')).toBeVisible();
  await page.getByLabel('Nombre del grupo').fill(unique('Foto'));
  await page.getByLabel('Torneo').click();
  await page.getByRole('option', { name: tournament.name }).click();
  await page.getByRole('button', { name: 'Crear grupo' }).click();
  await expect(page.getByRole('alert').getByText('no está disponible')).toBeVisible();
});

test('unirse por enlace y ser activado por el administrador', async ({ browser, request }) => {
  const [tournament, owner] = [await createTournament(request), await createUser(request, 'Dora')];
  const guest = await createUser(request, 'Iván');
  const group = await post(request, owner, '/groups', {
    name: unique('Oficina'),
    tournamentId: tournament.id,
  });

  const guestPage = await (await browser.newContext()).newPage();
  await guestPage.goto(`/groups/join?code=${group.code}`);
  await expect(guestPage).toHaveURL(/\/login\?returnUrl=/);
  await guestPage.getByLabel('Correo', { exact: true }).fill(guest.email);
  await guestPage.getByLabel('Contraseña', { exact: true }).fill(guest.password);
  await guestPage.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(guestPage.getByRole('heading', { name: group.name })).toBeVisible();
  await expect(guestPage.getByText('Lo administra Dora Prueba.')).toBeVisible();
  await checkLooks(guestPage, 'join');
  await guestPage.getByRole('button', { name: 'Unirme', exact: true }).click();
  await expect(guestPage.getByText('Dora Prueba debe activarte')).toBeVisible();
  // No administra: sin edición ni interruptores.
  await expect(guestPage.getByRole('link', { name: 'Editar grupo' })).toHaveCount(0);
  await expect(guestPage.getByRole('switch')).toHaveCount(0);
  await guestPage.goto(`/groups/${group.id}/edit`);
  await expect(guestPage.getByText('No tienes permiso')).toBeVisible();

  // Volver a usar el enlace no es un error sin salida.
  await guestPage.goto(`/groups/join?code=${group.code}`);
  await guestPage.getByRole('button', { name: 'Unirme', exact: true }).click();
  await expect(guestPage.getByText('Ya perteneces a este grupo.')).toBeVisible();

  const ownerPage = await (await browser.newContext()).newPage();
  await signIn(ownerPage, owner);
  await ownerPage.getByRole('link', { name: group.name }).click();
  await ownerPage.getByRole('tab', { name: 'Miembros' }).click();
  const toggle = ownerPage.getByRole('switch', { name: 'Iván Prueba puede pronosticar' });
  await expect(toggle).not.toBeChecked();
  await toggle.click();
  await expect(ownerPage.getByText('Iván ya puede pronosticar')).toBeVisible();
  await expect(toggle).toBeChecked();
  await checkLooks(ownerPage, 'members');

  await guestPage.goto(`/groups/${group.id}`);
  await expect(guestPage.getByRole('heading', { name: group.name })).toBeVisible();
  await expect(guestPage.getByText('debe activarte')).toHaveCount(0);
});

test('la invitación sobrevive al registro', async ({ page, request }) => {
  const [tournament, owner] = [await createTournament(request), await createUser(request)];
  const group = await post(request, owner, '/groups', {
    name: unique('Familia'),
    tournamentId: tournament.id,
  });
  const email = uniqueEmail('invitada');
  await page.goto(`/groups/join?code=${group.code}`);
  await page.getByRole('main').getByRole('link', { name: 'Crear cuenta' }).click();
  await page.getByLabel('Nombre', { exact: true }).fill('Eva');
  await page.getByLabel('Apellido', { exact: true }).fill('Ruiz');
  await page.getByLabel('Correo', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await page.getByLabel('País', { exact: true }).click();
  await page.getByRole('option', { name: 'Guatemala' }).click();
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByRole('heading', { name: 'Revisa tu correo' })).toBeVisible();

  await page.goto(await linkFromMail(request, email, 'Confirmación'));
  await page.getByRole('button', { name: 'Confirmar correo' }).click();
  await page.getByRole('main').getByRole('link', { name: 'Iniciar sesión' }).click();
  await page.getByLabel('Correo', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.getByRole('heading', { name: group.name })).toBeVisible();
});

test('código desconocido y grupo ajeno', async ({ page, request }) => {
  const [tournament, owner] = [await createTournament(request), await createUser(request)];
  const group = await post(request, owner, '/groups', {
    name: unique('Ajeno'),
    tournamentId: tournament.id,
  });
  await signIn(page, await createUser(request));
  await page.getByRole('link', { name: 'Unirme a un grupo' }).click();
  await page.getByLabel('Código del grupo').fill('zz-zz zz');
  await expect(page.getByLabel('Código del grupo')).toHaveValue('ZZZZZZ');
  await expect(page.getByText('El código no corresponde')).toBeVisible();

  await page.goto(`/groups/${group.id}`);
  await expect(page.getByText('No perteneces a este grupo.')).toBeVisible();
  await expect(page.getByText('Copiar enlace')).toHaveCount(0);
  await page.goto('/groups/99999999');
  await expect(page.getByText('no existe o fue eliminado')).toBeVisible();
});

test('un ADMIN agrega usuarios a cualquier grupo', async ({ page, request }) => {
  const [tournament, owner] = [await createTournament(request), await createUser(request)];
  const added = await createUser(request, 'Nora');
  const group = await post(request, owner, '/groups', {
    name: unique('Club'),
    tournamentId: tournament.id,
  });
  await signIn(page, ADMIN);
  await page.goto(`/groups/${group.id}/members`);
  await page.getByLabel('Agregar usuario').pressSequentially(added.email);
  await page.getByRole('option', { name: new RegExp(added.email) }).click();
  await expect(page.getByText('Nora se agregó al grupo')).toBeVisible();
  await expect(page.getByRole('switch', { name: 'Nora Prueba puede pronosticar' })).toBeChecked();
});
