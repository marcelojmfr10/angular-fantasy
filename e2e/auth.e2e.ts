import { expect } from '@playwright/test';
import {
  checkLooks,
  createUser,
  linkFromMail,
  PASSWORD,
  signIn,
  test,
  uniqueEmail,
} from './support';

test('registro, confirmación por correo y login', async ({ page, request }) => {
  const email = uniqueEmail('nueva');
  await page.goto('/register');

  // Enviar vacío marca los campos y lleva el foco al primero.
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByText('Completa este campo')).toHaveCount(5);
  await expect(page.getByLabel('Nombre', { exact: true })).toBeFocused();
  await checkLooks(page, 'register');

  await page.getByLabel('Nombre', { exact: true }).fill('Lucía');
  await page.getByLabel('Apellido', { exact: true }).fill('Méndez');
  await page.getByLabel('Correo', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await page.getByLabel('País', { exact: true }).click();
  await page.getByRole('option', { name: 'Guatemala' }).click();
  await page.getByRole('button', { name: 'Crear cuenta' }).click();
  await expect(page.getByRole('heading', { name: 'Revisa tu correo' })).toBeVisible();

  // Sin confirmar no entra, y se ofrece reenviar el correo.
  await page.getByRole('main').getByRole('link', { name: 'Iniciar sesión' }).click();
  await page.getByLabel('Correo', { exact: true }).fill(email);
  await page.getByLabel('Contraseña', { exact: true }).fill(PASSWORD);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.getByRole('alert')).toContainText('Confirma tu correo');
  await checkLooks(page, 'login-error');
  await page.getByRole('link', { name: 'Enviar correo de confirmación' }).click();
  await expect(page.getByLabel('Correo', { exact: true })).toHaveValue(email);

  const link = await linkFromMail(request, email, 'Confirmación');
  await page.goto(link);
  await page.getByRole('button', { name: 'Confirmar correo' }).click();
  await expect(page.getByRole('heading', { name: 'Correo confirmado' })).toBeVisible();

  // El enlace es de un solo uso.
  await page.goto(link);
  await page.getByRole('button', { name: 'Confirmar correo' }).click();
  await expect(page.getByRole('alert')).toContainText('El enlace venció o ya se usó');

  await signIn(page, { email, password: PASSWORD });
});

test('credenciales incorrectas no cierran ni abren sesión', async ({ page, request }) => {
  const user = await createUser(request);
  await page.goto('/login');
  await page.getByLabel('Correo', { exact: true }).fill(user.email);
  await page.getByLabel('Contraseña', { exact: true }).fill('otra');
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page.getByRole('alert')).toContainText('no son correctos');
  await expect(page).toHaveURL(/\/login$/);
});

test('recuperar contraseña', async ({ page, request }) => {
  const user = await createUser(request);
  await page.goto('/login');
  await page.getByRole('link', { name: '¿Olvidaste tu contraseña?' }).click();
  await expect(page.getByRole('heading', { name: 'Recuperar contraseña' })).toBeVisible();
  await page.getByLabel('Correo', { exact: true }).fill(user.email);
  await page.getByRole('button', { name: 'Enviar enlace' }).click();
  await expect(page.getByRole('heading', { name: 'Revisa tu correo' })).toBeVisible();

  await page.goto(await linkFromMail(request, user.email, 'Recuperación'));
  await page.getByLabel('Contraseña nueva', { exact: true }).fill('corta');
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
  await expect(page.getByLabel('Contraseña nueva', { exact: true })).toBeFocused();
  await checkLooks(page, 'reset');
  await page.getByLabel('Contraseña nueva', { exact: true }).fill('Distinta#2027');
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
  await expect(page.getByRole('heading', { name: 'Contraseña cambiada' })).toBeVisible();
  await signIn(page, { email: user.email, password: 'Distinta#2027' });
});

test('perfil: datos, contraseña, idioma y cierre de sesión', async ({ page, request }) => {
  const user = await createUser(request);

  // Una ruta privada vuelve a su destino después del login.
  await page.goto('/profile');
  await expect(page).toHaveURL(/\/login\?returnUrl=%2Fprofile$/);
  await page.getByLabel('Correo', { exact: true }).fill(user.email);
  await page.getByLabel('Contraseña', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Iniciar sesión' }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(page.getByLabel('País', { exact: true })).toContainText(/\w/);
  await checkLooks(page, 'profile');

  await page.getByLabel('Nombre', { exact: true }).fill('Beatriz');
  await page.getByLabel('Teléfono', { exact: true }).fill('5555-1234');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByText('Cambios guardados')).toBeVisible();
  await page.reload();
  await expect(page.getByLabel('Nombre', { exact: true })).toHaveValue('Beatriz');
  await expect(page.getByLabel('Teléfono', { exact: true })).toHaveValue('5555-1234');

  // La contraseña actual incorrecta es un error del formulario: la sesión sigue.
  await page.getByLabel('Contraseña actual', { exact: true }).fill('mala');
  await page.getByLabel('Contraseña nueva', { exact: true }).fill('Distinta#2027');
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
  await expect(page.getByRole('alert').getByText('La contraseña actual no es')).toBeVisible();
  await page.getByLabel('Contraseña actual', { exact: true }).fill(user.password);
  await page.getByRole('button', { name: 'Cambiar contraseña' }).click();
  await expect(page.getByText('Contraseña cambiada')).toBeVisible();
  await expect(page.getByLabel('Contraseña actual', { exact: true })).toHaveValue('');
  await expect(page.getByText('Completa este campo')).toHaveCount(0);

  await page.getByRole('button', { name: 'Idioma' }).click();
  await page.getByRole('menuitemradio', { name: 'English' }).click();
  await expect(page.getByRole('heading', { name: 'Profile' })).toBeVisible();

  await page.getByRole('button', { name: 'Your account' }).click();
  await page.getByRole('menuitem', { name: 'Sign out' }).click();
  await expect(page.getByRole('link', { name: 'Sign in' })).toBeVisible();
  await page.goto('/profile');
  await expect(page).toHaveURL(/\/login/);
});

test('un token rechazado por la API cierra la sesión', async ({ page, request }) => {
  await signIn(page, await createUser(request));
  await page.evaluate(() => {
    const session = JSON.parse(localStorage.getItem('fantasy.session')!);
    localStorage.setItem('fantasy.session', JSON.stringify({ ...session, token: 'vencido' }));
  });
  await page.goto('/profile');
  await expect(page).toHaveURL(/\/login\?returnUrl=/);
});

test('cerrar la sesión en otra pestaña saca de lo privado', async ({ page, context, request }) => {
  await signIn(page, await createUser(request));
  await page.goto('/profile');
  await expect(page.getByLabel('Apellido', { exact: true })).toHaveValue('Prueba');
  const other = await context.newPage();
  await other.goto('/');
  await other.getByRole('button', { name: 'Tu cuenta' }).click();
  await other.getByRole('menuitem', { name: 'Cerrar sesión' }).click();
  await expect(page).toHaveURL(/\/login\?returnUrl=%2Fprofile$/);
});

test('una sesión vencida no estorba en el enlace de recuperación', async ({ page, request }) => {
  await signIn(page, await createUser(request));
  await page.evaluate(() => {
    const session = JSON.parse(localStorage.getItem('fantasy.session')!);
    localStorage.setItem('fantasy.session', JSON.stringify({ ...session, token: 'vencido' }));
  });
  const rejected = page.waitForResponse((response) => response.url().endsWith('/users/me'));
  await page.goto('/reset-password?token=x');
  expect((await rejected).status()).toBe(401);
  await expect(page.getByRole('link', { name: 'Iniciar sesión' }).first()).toBeVisible();
  await expect(page).toHaveURL(/\/reset-password/);
});
