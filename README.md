# Fantasy Web

Cliente web de Fantasy: pronósticos de fútbol por grupos. Consume la API REST y el canal en tiempo real de [nest-fantasy](https://github.com/marcelojmfr10/nest-fantasy).

- **Visitantes:** grupos en juego y sus posiciones, sin cuenta.
- **Usuarios:** cuenta y perfil, grupos (crear, editar, invitar, unirse, activar miembros), pronósticos, posiciones y resultados.
- **Administradores (`ADMIN`):** torneos, equipos, países, partidos y usuarios, en `/admin`.
- Actualización en tiempo real, tema claro y oscuro, español e inglés.

El diseño y las decisiones están en [`docs/plan.md`](docs/plan.md).

## Stack

- Angular 22 (standalone, signals, sin zone.js) y Angular Material
- `socket.io-client` para los avisos en tiempo real
- Transloco (español e inglés), iconos de `@mdi/js`, tipografía Saira autoalojada
- Vitest, ESLint (`angular-eslint`) y Prettier

## Puesta en marcha

Requisitos: Node 22.22.3 o superior de la rama 22, 24.15 o superior de la rama 24, o 26 en adelante.

```bash
npm install
npm start        # http://localhost:4200
```

Para entrar en `/admin`, crear el primer administrador con el script `create-admin` de la API.

La API permite este origen con `CORS_ORIGINS=http://localhost:4200` y arma los enlaces de sus correos con `FRONTEND_URL=http://localhost:4200`.

## Configuración

La URL de la API está en `src/environments`: `http://localhost:3000/api` en desarrollo y `/api` (mismo origen) en producción. Todo lo que hay ahí es público.

El canal en tiempo real usa el mismo origen que la API, en `/socket.io`. En producción, el proxy debe enviar a la API tanto `/api` como `/socket.io`, este último con WebSocket habilitado.

Es una aplicación de una sola página: el servidor web debe responder `index.html` en las rutas que no son archivos. Los enlaces de los correos y las invitaciones dependen de eso.

El tema, el idioma y la sesión se guardan en `localStorage` (`fantasy.theme`, `fantasy.language`, `fantasy.session`). `fantasy.invite` recuerda hasta 7 días el enlace de invitación de quien aún no tiene cuenta.

## Pruebas e2e

Playwright usa el Chrome instalado, la API real y Mailpit. La API de pruebas corre en el puerto 3001 con su propia base, `fantasy_web_e2e`; no toca `fantasydb` ni lee el correo o Cloudinary de su `.env`.

```bash
npm run e2e:api   # terminal 1: crea la base si falta, migra, compila y arranca la API
npm run e2e       # terminal 2: levanta la web en el 4201 y ejecuta las pruebas
```

Requisitos: el `docker compose` de la API en marcha. Si la API no está en `../../nest/fantasy-api`, indicar su carpeta con `FANTASY_API_DIR`. Con `SHOTS=<carpeta>` se guardan capturas en claro, oscuro, móvil y escritorio.

## Scripts

| Comando | Qué hace |
|---|---|
| `npm start` | Servidor de desarrollo |
| `npm run build` | Compila a `dist/` |
| `npm run lint` | ESLint |
| `npm run format` | Prettier (escribe los cambios) |
| `npm run format:check` | Prettier (solo comprueba) |
| `npm test -- --watch=false` | Pruebas unitarias, una ejecución |
| `npm run e2e:api`, `npm run e2e` | API de pruebas y pruebas e2e |
