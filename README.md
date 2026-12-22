# Fantasy Web

Cliente web de Fantasy: pronósticos de fútbol por grupos. Consume la API REST y el canal en tiempo real de [nest-fantasy](https://github.com/marcelojmfr10/nest-fantasy).

El diseño y las fases de trabajo están en [`docs/plan.md`](docs/plan.md). Hecho hasta ahora: núcleo (tema, idiomas, sesión, errores) y portada.

## Stack

- Angular 22 (standalone, signals, sin zone.js) y Angular Material
- Transloco (español e inglés), iconos de `@mdi/js`, tipografía Saira autoalojada
- Vitest, ESLint (`angular-eslint`) y Prettier

## Puesta en marcha

Requisitos: Node 22.22.3 o superior de la rama 22, 24.15 o superior de la rama 24, o 26 en adelante.

```bash
npm install
npm start        # http://localhost:4200
```

La API permite este origen con `CORS_ORIGINS=http://localhost:4200` y arma los enlaces de sus correos con `FRONTEND_URL=http://localhost:4200`.

## Configuración

La URL de la API está en `src/environments`: `http://localhost:3000/api` en desarrollo y `/api` (mismo origen) en producción. Todo lo que hay ahí es público.

El tema, el idioma y la sesión se guardan en `localStorage` (`fantasy.theme`, `fantasy.language`, `fantasy.session`).

## Scripts

| Comando | Qué hace |
|---|---|
| `npm start` | Servidor de desarrollo |
| `npm run build` | Compila a `dist/` |
| `npm run lint` | ESLint |
| `npm run format` | Prettier (escribe los cambios) |
| `npm run format:check` | Prettier (solo comprueba) |
| `npm test -- --watch=false` | Pruebas unitarias, una ejecución |
