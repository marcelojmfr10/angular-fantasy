// Arranca la API de pruebas en el puerto 3001 con su propia base (`fantasy_web_e2e`).
// Todas las variables se fijan aquí para no usar las del `.env` de la API.
import { spawnSync, spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const cwd =
  process.env.FANTASY_API_DIR ??
  fileURLToPath(new URL('../../../nest/fantasy-api', import.meta.url));
const DATABASE = 'fantasy_web_e2e';
const WEB = 'http://localhost:4201';

const env = {
  ...process.env,
  NODE_ENV: 'development',
  PORT: '3001',
  DATABASE_URL: `postgresql://postgres:postgres@localhost:5434/${DATABASE}?schema=public`,
  CORS_ORIGINS: WEB,
  FRONTEND_URL: WEB,
  JWT_SECRET: 'solo-pruebas-locales-0123456789-abcdefghij',
  JWT_EXPIRES_IN: '1h',
  MAIL_PROVIDER: 'smtp',
  MAIL_FROM: 'Fantasy <no-reply@fantasy.local>',
  SMTP_HOST: 'localhost',
  SMTP_PORT: '1025',
  SMTP_USER: '',
  SMTP_PASSWORD: '',
  SMTP_STARTTLS: 'never',
  RESEND_API_KEY: '',
  CLOUDINARY_URL: '',
  AUTH_THROTTLE_LIMIT: '1000',
  ADMIN_EMAIL: 'admin@fantasy.test',
  ADMIN_PASSWORD: 'Admin#2026',
};

function run(command) {
  const { status } = spawnSync(command, { cwd, env, shell: true, stdio: 'inherit' });
  if (status !== 0) process.exit(status ?? 1);
}

const psql = `docker exec fantasy_database psql -U postgres -tAc`;
const exists = spawnSync(`${psql} "select 1 from pg_database where datname = '${DATABASE}'"`, {
  shell: true,
  encoding: 'utf8',
});
if (exists.status !== 0) {
  console.error('Falta la base de datos: ejecutar `docker compose up -d` en la API.');
  process.exit(1);
}
if (exists.stdout.trim() !== '1') run(`${psql} "create database ${DATABASE}"`);

run('npx prisma migrate deploy');
run('npx prisma db seed');
run('npm run create-admin');
run('npm run build');
spawn(process.execPath, ['dist/main'], { cwd, env, stdio: 'inherit' }).on('exit', (code) =>
  process.exit(code ?? 0),
);
