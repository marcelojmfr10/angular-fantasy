# Cliente web de Fantasy en Angular

> Plan original, ya terminado. Cambió durante el desarrollo:
> - Navegación con menú de cuenta y pestañas, sin barra inferior ni lateral.
> - Paginador propio (`<app-list>`) y selector de fecha del navegador, no los de Material.
> - Textos en `src/i18n`, dentro del bundle, no en `public/i18n`.
> - La pestaña "Balance" se llama "Resultados".

## Context

La API NestJS (`C:\dev\nest\fantasy-api`) ya está completa, incluido el tiempo real, pero no tiene cliente propio. El único frontend es el Blazor de `C:\csharp\fantasy`, atado al backend .NET. Se crea un cliente Angular con las mismas funciones, tema claro/oscuro, español/inglés, actualización en tiempo real y una interfaz cuidada.

**Decidido por el usuario:** estilo "marcador de estadio", Angular Material con tema propio, español e inglés.

**Decisiones mías (corregibles):**
- Carpeta `C:\dev\angular\fantasy-web`, igual que `C:\dev\nest\fantasy-api`. `C:\dev\angular` está vacía.
- Alcance: paridad con Blazor (visitante, usuario y administrador).
- La API y el repo .NET no se modifican.

**Alternativas descartadas:** CDK + Tailwind (más componentes que mantener) y PrimeNG (dependencia externa grande, difícil de personalizar).

## Stack

- Angular 22.3 (standalone, signals, zoneless, rutas lazy), Angular Material/CDK 22.3, TypeScript estricto, SCSS.
- `@jsverse/transloco` 8 para cambiar de idioma sin recargar. `socket.io-client` 4.
- Vitest (unitarias) y Playwright con el Chrome instalado (`channel: 'chrome'`, sin descargar navegadores).
- Antes de escribir código, consultar la documentación vigente de Angular 22: formularios, `httpResource` y pruebas pueden haber cambiado.

## Diseño visual

El marcador es el único elemento llamativo: panel azul noche con dígitos amarillos, **igual en ambos temas**. Todo lo demás es sobrio.

| Token | Claro | Oscuro |
|---|---|---|
| fondo | tiza `#F3F6FB` | noche `#0E1B3D` |
| superficie | `#FFFFFF` | `#172750` |
| texto | `#13203F` | `#E8EDF9` |
| primario (césped) | `#1B7A43` | `#5CCB88` |
| marcador | fondo `#0A1430`, dígitos `#FFC928` | igual, con borde |
| error (tarjeta roja) | `#C62F2F` | `#FF8A80` |

- Tipografía: Saira variable autoalojada (`@fontsource-variable/saira`). Condensada y pesada en los marcadores, ancho normal en el texto. Números tabulares.
- Contenido alineado a la izquierda. Barra inferior en móvil y lateral en escritorio.
- Movimiento: solo el dígito que cambia al llegar un resultado. Respeta `prefers-reduced-motion`.
- Evitar tarjetas idénticas, degradados, rótulos en mayúsculas y texto de relleno.

```
Grupo "Amigos del barrio"            Código K7Q2MZ [Copiar enlace]
[Pronósticos] [Posiciones] [Balance] [Miembros]

 Hoy, 19:00                                  Cierra en 42 min
 Guatemala  (escudo) ┃ [-] 2 [+] : [-] 1 [+] ┃ (escudo)  Panamá
                                             [Guardar pronóstico]
 Ayer                                        Final 2:1, +10 puntos
```

## Estructura (`src/app`)

- `core/`: `api/` (modelos y un servicio por recurso), `auth/` (`AuthStore`, interceptor, guards), `realtime/`, `i18n/`, `theme/`, `errors/`.
- `shared/`: marcador, escudo/avatar (con iniciales), lista paginada con búsqueda, campo de imagen, confirmación, estados vacío/carga/error.
- `features/`: `home`, `auth`, `profile`, `groups`, `admin` (países, equipos, torneos, partidos, usuarios).
- `layout/`: navegación y menús de cuenta, tema e idioma.
- `src/i18n/es.json` y `en.json` (un chunk con hash por idioma). URL de la API en `src/environments`.

## Rutas

| Ruta | Acceso |
|---|---|
| `/` (visitante: grupos públicos; usuario: sus grupos) | público |
| `/login`, `/register`, `/forgot-password`, `/resend-confirmation` | público |
| `/confirm-email?token=`, `/reset-password?token=` (enlaces fijados por los correos de la API) | público |
| `/groups/:id` con pestañas; un visitante solo ve posiciones | público |
| `/groups/new`, `/groups/:id/edit`, `/groups/join?code=` (vista previa antes de unirse) | sesión |
| `/groups/:id/matches/:matchId` (pronósticos de los demás) | sesión |
| `/profile` (datos y contraseña) | sesión |
| `/admin/countries`, `teams`, `tournaments`, `tournaments/:id/teams`, `tournaments/:id/matches`, `users` | ADMIN |

Los guards conservan `returnUrl`, para que un enlace de invitación sobreviva al login. Solo se aceptan rutas internas.

## Comportamiento clave

- **Sesión:** token en `localStorage`; al arrancar se valida con `GET /users/me`. El interceptor añade `Bearer` solo a la API. Un 401 sin código `ERRxxx` cierra la sesión; `ERR006` es un error de formulario.
- **Errores:** `ERR001` a `ERR022` traducidos, más 429 (límite de `/auth`), 503 (imágenes sin Cloudinary), 413 y fallo de red. En `ERR008`, ofrecer reenviar la confirmación.
- **Tema:** sistema, claro u oscuro. Se guarda y se aplica antes del primer pintado.
- **Idioma:** detecta el del navegador y guarda la elección. Cambia `lang`, fechas, paginador y selector de fecha de Material. Se envía como `language` en registro, reenvío y recuperación.
- **Tiempo real:** un `RealtimeService` conecta a `/realtime` con token opcional y reconecta al cambiar la sesión. Lleva la cuenta de suscriptores por grupo. Al reconectar, vuelve a suscribirse y recarga los datos.
  - `matchChanged`: pronósticos, posiciones y balance. `membersChanged`: miembros y membresía propia. `groupsChanged`: mis grupos.
  - Agrupa ráfagas de eventos. Nunca pisa un marcador que el usuario está escribiendo.
  - Indicador discreto cuando se pierde la conexión.
- **Plazo:** cuenta atrás hasta 10 minutos antes del partido. Al llegar a cero bloquea la edición y recarga. La API tiene la última palabra (`ERR018`).
- **Partidos (admin):** fecha local en pantalla, UTC al enviar. Cerrar, corregir y reabrir piden confirmación, porque recalculan puntos.
- **Accesibilidad:** foco visible, teclado, contraste AA y etiquetas en los controles del marcador.

## Límites de la API que el cliente respeta

- `GET /groups/:id` no devuelve el código: se toma de `GET /groups` (mis grupos). Un ADMIN que no es miembro no lo verá.
- `GET /users` es solo para ADMIN: el administrador de un grupo invita con código o enlace y activa miembros. "Agregar usuario" aparece solo para ADMIN.
- No hay endpoint para subir foto de perfil: se muestran `photoUrl` o iniciales.
- El socket solo se suscribe por grupo: la pantalla de partidos del admin se recarga tras sus propios cambios, no con los de otro admin.

## Pasos

**Flujo de git (pedido por el usuario):** una rama por fase, commits pequeños y push. El usuario abre el PR y lo fusiona a `main`. Nunca hago merge ni push directo a `main` después del scaffold. Cada fase parte de `main` actualizado, así que al terminar una aviso y espero su merge.

**Paso 0, scaffold en `main` (al aprobar este plan):**
- Angular CLI, git, lint, Material y Vitest. `README.md` y `AGENTS.md` iniciales, y este diseño en `docs/`.
- Comprobar `build`, `lint` y `test`; commit inicial local.
- **Parar aquí.** El usuario crea el repositorio de GitHub y pasa la URL (vacío, sin README ni licencia, para que el primer push no choque). Con ella: `git remote add origin` y push inicial de `main`, que hace falta como base de los PR.

**Fases, una rama cada una:**

| Rama | Contenido |
|---|---|
| `feat/core` | tokens, tema, fuente, i18n, layout, API, sesión, errores |
| `feat/auth` | autenticación y perfil |
| `feat/groups` | inicio, listado, crear/editar, unirse, miembros |
| `feat/predictions` | pronósticos, posiciones, balance, vista por partido |
| `feat/realtime` | socket, resuscripción, recargas |
| `feat/admin` | catálogos, partidos y usuarios |
| `test/e2e` | recorrido Playwright, revisión visual y de accesibilidad, documentación final |

Antes de cada push: `build`, `lint`, `test` y capturas de las pantallas nuevas en claro y oscuro.

## Verificación

**Automática:** `npm run build`, `npm run lint`, `npm test`, `npm run e2e`. Unitarias para sesión e interceptor, guards y `returnUrl`, traducción de errores, plazo, realtime (resuscripción, conteo) y borradores. Una prueba comprueba que `es.json` y `en.json` tienen las mismas claves.

**Entorno e2e aislado:** base nueva `fantasy_web_e2e` en el contenedor `fantasy_database`, con `prisma migrate deploy`, seed y `create-admin`. API en el puerto 3001 con variables de entorno propias: `MAIL_PROVIDER=smtp` (Mailpit), `CLOUDINARY_URL` vacía, `CORS_ORIGINS` del cliente y límite de `/auth` alto. No se tocan `fantasydb`, `fantasy_test` ni `.env`.

**Recorrido con Playwright:**
1. Registro, confirmación con el enlace de Mailpit y login.
2. El admin crea equipos, torneo y partido.
3. Un usuario crea un grupo; otro se une por enlace y es activado.
4. Pronostican; el admin cierra el partido y **otra sesión abierta ve puntos y posiciones sin recargar**.
5. Corte y recuperación de la conexión, con un borrador sin guardar que se conserva.
6. Un usuario normal no entra en `/admin`; un visitante ve posiciones.

**Visual:** capturas a 375 y 1280 px, en claro/oscuro y es/en, revisadas con `frontend-design`; corregir desbordes y contraste. Accesibilidad con axe.

**Cierre:** skills `code-review` y `verification-before-completion`. La subida real a Cloudinary no se prueba, para no usar la cuenta del usuario; se verifican el formulario enviado y el error 503.
