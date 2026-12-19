import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const backendRoot = path.resolve(__dirname, '..', '..');

dotenv.config({ path: path.join(backendRoot, '.env') });

function parsePort(rawValue, fallback, name) {
  const value = rawValue ?? String(fallback);
  const parsed = Number.parseInt(value, 10);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`Environment variable ${name} harus berupa angka port valid (1-65535).`);
  }
  return parsed;
}

function requireString(name, { allowEmpty = false } = {}) {
  const value = process.env[name];
  if (value === undefined) {
    throw new Error(`Environment variable wajib ${name} belum didefinisikan.`);
  }
  if (!allowEmpty && value.trim() === '') {
    throw new Error(`Environment variable wajib ${name} tidak boleh kosong.`);
  }
  return value.trim();
}

const allowedNodeEnvs = ['development', 'production', 'test'];
const nodeEnv = (process.env.NODE_ENV || 'development').trim();
if (!allowedNodeEnvs.includes(nodeEnv)) {
  throw new Error(`Environment variable NODE_ENV harus salah satu dari: ${allowedNodeEnvs.join(', ')}.`);
}

const rawCorsOrigin = (process.env.CORS_ORIGIN || 'http://localhost:5173').trim();
const corsOrigins = rawCorsOrigin
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

if (corsOrigins.length === 0) {
  throw new Error('Environment variable CORS_ORIGIN tidak boleh kosong.');
}

const uploadDirRaw = (process.env.UPLOAD_DIR || 'uploads').trim();
const uploadDir = path.isAbsolute(uploadDirRaw)
  ? uploadDirRaw
  : path.resolve(backendRoot, uploadDirRaw);

const fonnteToken = (process.env.FONNTE_TOKEN || '').trim();
const fonnteEnabledRaw = (process.env.FONNTE_ENABLED ?? (fonnteToken ? 'true' : 'false'))
  .trim()
  .toLowerCase();
const fonnteEnabled = fonnteEnabledRaw !== 'false' && fonnteEnabledRaw !== '0' && Boolean(fonnteToken);

const env = Object.freeze({
  nodeEnv,
  backendRoot,
  port: parsePort(process.env.PORT, 5000, 'PORT'),
  corsOrigin: corsOrigins.length === 1 ? corsOrigins[0] : corsOrigins,
  uploadDir,
  jwt: Object.freeze({
    secret: requireString('JWT_SECRET'),
    expiresIn: (process.env.JWT_EXPIRES_IN || '1d').trim(),
  }),
  db: Object.freeze({
    host: requireString('DB_HOST'),
    port: parsePort(process.env.DB_PORT, 3306, 'DB_PORT'),
    user: requireString('DB_USER'),
    password: requireString('DB_PASSWORD', { allowEmpty: true }),
    name: requireString('DB_NAME'),
  }),
  fonnte: Object.freeze({
    enabled: fonnteEnabled,
    token: fonnteToken,
    baseUrl: (process.env.FONNTE_BASE_URL || 'https://api.fonnte.com').trim().replace(/\/+$/, ''),
    countryCode: (process.env.FONNTE_COUNTRY_CODE || '62').trim(),
  }),
});

export default env;
