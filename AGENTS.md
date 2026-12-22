# AGENTS.md

Guía para agentes de código. La documentación para personas está en `README.md`; el diseño y las fases, en `docs/plan.md`.

## Proyecto

Cliente Angular de la API NestJS `C:\dev\nest\fantasy-api` (contratos en su `README.md` y en `/docs`). No modificar ese repositorio desde aquí.

Antes de dar algo por terminado: `npm run e2e` (con `npm run e2e:api` en marcha), `npm run build`, `npm run lint`, `npm run format:check` y `npm test -- --watch=false`.

## Dónde está cada cosa

| Necesito... | Archivo |
|---|---|
| Proveedores y arranque | `src/app/app.config.ts` |
| Rutas (`title` es una clave de traducción) | `src/app/app.routes.ts` |
| URL y contratos de la API | `src/environments`, `src/app/core/api/` |
| Sesión, interceptor, guards, `safeReturnUrl` | `src/app/core/auth/` |
| Error de la API a clave de traducción | `src/app/core/errors/error-key.ts` |
| Idioma y textos | `src/app/core/i18n/`, `src/i18n/*.json` |
| Tema y colores | `src/app/core/theme/`, `src/styles.scss`, `public/preferences-init.js` |
| Campos, validación y envío de formularios | `src/app/shared/forms/` (`submission()`, `requiredText()`, `strongPassword()`) |
| Cuenta y perfil | `src/app/features/auth/`, `src/app/features/profile/` |
| Grupos y miembros | `src/app/features/groups/` |
| Grupo abierto, membresía y permisos de sus pestañas | `src/app/features/groups/group-context.ts` (`GroupContext`) |
| Pronósticos, posiciones, resultados, vista por partido | `src/app/features/predictions/` (reglas en `prediction-rules.ts`) |
| Fechas en la zona y el idioma del usuario | `src/app/core/i18n/date-formats.ts` |
| Local, marcador y visitante | `src/app/shared/fixture.ts` |
| Avisos en tiempo real | `src/app/core/realtime/realtime.ts` (`watchGroup()`, `watchMyGroups()`, `offline`) |
| Conservar el último valor si falla una recarga | `src/app/shared/keep-latest.ts` |
| Administración (`/admin`, solo ADMIN) | `src/app/features/admin/` (`admin.routes.ts`, `AdminApi`, `match-result.ts` para cerrar partidos) |
| Buscar y elegir en una lista de la API | `src/app/shared/forms/finder.ts` |
| Formulario que sigue a sus datos sin pisar lo editado | `src/app/shared/forms/follow-source.ts` |
| Recarga que no se pierde durante la primera carga | `src/app/shared/reloader.ts` |
| Listas paginadas, carga y reintento | `src/app/shared/list/` (`Paged`, `<app-list>`, `<app-load-state>`) |
| Avisos y confirmaciones | `src/app/shared/notifier.ts`, `confirm-dialog.ts` |
| Imagen de grupo, torneo o equipo; subida | `src/app/shared/emblem.ts`, `forms/image-field.ts`, `forms/form-data.ts` |
| e2e (API real, Mailpit, axe) | `e2e/` (`test`, `createUser()`, `createMatch()`, `createGroup()`, `openPage()` para otra persona, `signIn()`, `checkLooks()`) |
| Marcador (resultado o editable), iconos | `src/app/shared/` |
| Cabecera y menús | `src/app/layout/shell.ts` |

## Reglas

- Todo texto visible sale de `src/i18n`, en los dos idiomas (una prueba compara las claves).
- Colores: solo variables `--mat-sys-*` y `--board-*`, nunca valores fijos en componentes. El marcador es igual en los dos temas y es el único elemento llamativo.
- `localStorage` solo a través de `core/storage.ts`. Sus claves se repiten en `preferences-init.js`: cambiarlas juntas.
- Formularios con Signal Forms: `submission(error, run)` para enviar, `<app-form-error>` para el fallo de la API y `<app-field-error>` dentro de `<mat-error>`. Las reglas de validación repiten las de los DTO de la API.
- `httpResource().value()` lanza si hubo error: leerlo solo tras `hasValue()`.
- El correo se valida solo en su forma básica (`emailAddress()`): el `email()` de Angular rechaza tildes que la API acepta.
- `GET /groups/:id` no trae el código: `GroupsApi.code()` lo busca en los grupos propios.
- Si un pronóstico sigue abierto lo decide la API (`isOpen`). El reloj local solo muestra la cuenta atrás y elige cuándo volver a consultar.
- Los marcadores sin guardar viven en `MyPredictions.drafts`, aparte de los datos: una recarga no debe pisarlos.
- Toda pantalla con datos de un grupo escucha con `Realtime` y recarga por REST. Los avisos no traen datos.
- Una recarga en segundo plano no debe vaciar la pantalla ni mover las filas: `Paged` o `keepLatest()`.
- Cerrar, corregir y reabrir un partido piden confirmación: recalculan puntos.
- Fechas de partidos: hora local en pantalla, UTC al enviar (`match-dates.ts`). Al editar se envía solo lo que cambió.
- Las e2e importan `test` de `e2e/support.ts`, que falla ante errores de consola. Pruebas cortas e independientes: corren en paralelo.
- Toda pantalla nueva pasa por `checkLooks()` en una prueba e2e. Tras navegar, esperar el título antes de rellenar campos.
- Un 401 sin código `ERRxxx` cierra la sesión (interceptor); con código es un error del formulario.
- Al perder la sesión solo se sale de las rutas con `authGuard` (`leaveIfProtected()`); las públicas siguen. Si otra pestaña cambia de cuenta, la app se recarga.
- El rol guardado solo decide qué se muestra: los permisos los aplica la API.
- Sin desborde horizontal desde 320 px y sin errores de axe en claro y oscuro.

- Git: una rama por fase, commits pequeños y push. **No hacer merge ni push a `main`**: el usuario abre el PR y lo fusiona.
- Nunca subir secretos: todo lo que entra en el bundle es público.
- Si cambian el comportamiento o la configuración, actualizar `README.md` y este archivo en el mismo cambio.

## Prácticas de Angular (generadas por Angular CLI)

You are an expert in TypeScript, Angular, and scalable web application development. You write functional, maintainable, performant, and accessible code following Angular and TypeScript best practices.

## TypeScript Best Practices

- Use strict type checking
- Prefer type inference when the type is obvious
- Avoid the `any` type; use `unknown` when type is uncertain

## Angular Best Practices

- Always use standalone components over NgModules
- Must NOT set `standalone: true` inside Angular decorators. It's the default in Angular v20+.
- Do NOT set `changeDetection: ChangeDetectionStrategy.OnPush` explicitly. `OnPush` is the default in Angular v22+.
- Use signals for state management
- Implement lazy loading for feature routes
- Do NOT use the `@HostBinding` and `@HostListener` decorators. Put host bindings inside the `host` object of the `@Component` or `@Directive` decorator instead
- Use `NgOptimizedImage` for all static images.
  - `NgOptimizedImage` does not work for inline base64 images.

## Accessibility Requirements

- It MUST pass all AXE checks.
- It MUST follow all WCAG AA minimums, including focus management, color contrast, and ARIA attributes.

## Components

- Keep components small and focused on a single responsibility
- Use `input()` and `output()` functions instead of decorators
- Use `model()` for two-way bound properties with `[(prop)]` syntax instead of pairing `input()` with `output()`
- Use `computed()` for derived state
- Use `linkedSignal()` for state derived from multiple reactive sources that must stay synchronized
- Prefer inline templates for small components
- Prefer Signal Forms (`@angular/forms/signals`) for new forms. They are stable in Angular v22+ and provide signal-based state, type-safe field access, and schema-based validation
- When not using Signal Forms, prefer Reactive forms instead of Template-driven ones
- Do NOT use `ngClass`, use `class` bindings instead
- Do NOT use `ngStyle`, use `style` bindings instead
- Do NOT import `CommonModule`, import only the directives and pipes the template uses, such as `AsyncPipe` or `DatePipe`
- When using external templates/styles, use paths relative to the component TS file.

## State Management

- Use signals for local component state
- Use `computed()` for derived state
- Keep state transformations pure and predictable
- Do NOT use `mutate` on signals, use `update` or `set` instead

## Templates

- Keep templates simple and avoid complex logic
- Use native control flow (`@if`, `@for`, `@switch`) instead of `*ngIf`, `*ngFor`, `*ngSwitch`
- Use the async pipe to handle observables
- Do not assume globals like (`new Date()`) are available.

## Services

- Design services around a single responsibility
- Prefer the `@Service` decorator over `@Injectable({providedIn: 'root'})` for new singleton services (Angular v22+)
- Use the `inject()` function instead of constructor injection
