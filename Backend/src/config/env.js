/**
 * Carga y valida las variables de entorno del sistema.
 * Centraliza el acceso a process.env para no dispersarlo.
 *
 * Reglas:
 *  - MONGO_URI y JWT_SECRET son obligatorias: sin ellas el backend no arranca.
 *  - R2 es opcional: si falta configuracion, el storage responde 503
 *    solo cuando se usa (ver config/r2.js), sin tumbar el resto de la API.
 */
import 'dotenv/config';

const PLACEHOLDER_JWT = 'cambiar_por_una_clave_larga_y_aleatoria';

function texto(nombre) {
  const valor = process.env[nombre];
  return typeof valor === 'string' ? valor.trim() : '';
}

function obligatoria(nombre) {
  const valor = texto(nombre);
  if (!valor) {
    throw new Error(`[env] Falta la variable obligatoria ${nombre} en el archivo .env`);
  }
  return valor;
}

function numero(nombre, porDefecto) {
  const valor = Number(texto(nombre));
  return Number.isFinite(valor) && valor > 0 ? valor : porDefecto;
}

const nodeEnv = texto('NODE_ENV') || 'development';
const jwtSecret = obligatoria('JWT_SECRET');

const MAIL_FROM_DEFAULT = 'LABFICAT <no-reply@labficat.local>';
const MAIL_PROVIDERS = ['smtp', 'gmailapi'];
const mailProviderRaw = (texto('MAIL_PROVIDER') || 'smtp').toLowerCase();
let mailProvider = ['gmail', 'gmail-api', 'gmailapi'].includes(mailProviderRaw)
  ? 'gmailapi'
  : mailProviderRaw;

if (!MAIL_PROVIDERS.includes(mailProvider)) {
  console.warn(
    `[env] Aviso: MAIL_PROVIDER "${mailProviderRaw}" no reconocido; se usara "smtp".`
  );
  mailProvider = 'smtp';
}

const mailFrom = texto('MAIL_FROM');
const gmailFrom = texto('GMAIL_FROM');
const from =
  (mailProvider === 'gmailapi'
    ? gmailFrom || mailFrom
    : mailFrom || gmailFrom) || MAIL_FROM_DEFAULT;

const r2AccountId = texto('R2_ACCOUNT_ID') || null;
const r2Endpoint =
  texto('R2_ENDPOINT') ||
  (r2AccountId ? `https://${r2AccountId}.r2.cloudflarestorage.com` : null);

if (nodeEnv === 'production') {
  if (jwtSecret === PLACEHOLDER_JWT || jwtSecret.length < 32) {
    throw new Error(
      '[env] JWT_SECRET insegura para produccion: use una clave aleatoria de al menos 32 caracteres'
    );
  }
} else if (jwtSecret === PLACEHOLDER_JWT || jwtSecret.length < 32) {
  console.warn(
    '[env] Aviso: JWT_SECRET es un valor de plantilla o demasiado corta. Cambiela antes de desplegar.'
  );
}

const env = {
  nodeEnv,
  port: numero('PORT', 3000),
  apiPrefix: texto('API_PREFIX') || '/api/v1',
  corsOrigin: texto('CORS_ORIGIN') || '*',

  mongoUri: obligatoria('MONGO_URI'),

  jwtSecret,
  jwtExpiresIn: texto('JWT_EXPIRES_IN') || '8h',
  jobsEnabled: texto('JOBS_ENABLED') === 'true',

  // Secreto para HMAC de codigos de recuperacion. Si no se define, se usa el
  // JWT_SECRET para no agregar una variable obligatoria mas.
  recoveryCodeSecret: texto('RECOVERY_CODE_SECRET') || jwtSecret,

  mail: {
    // 'smtp' (credenciales clasicas) o 'gmailapi' (Gmail con OAuth2).
    provider: mailProvider,
    host: texto('MAIL_HOST') || null,
    port: numero('MAIL_PORT', 587),
    secure: texto('MAIL_SECURE') === 'true',
    // 'smtp' (real) o 'json' (solo pruebas: no abre conexion de red).
    transport: texto('MAIL_TRANSPORT') || 'smtp',
    user: texto('MAIL_USER') || null,
    pass: texto('MAIL_PASS') || null,
    from,
    toProduccion: texto('MAIL_TO_PRODUCCION') || null,
    gmail: {
      // Cuenta autenticada por OAuth2 (debe coincidir con GMAIL_FROM o un alias).
      user: texto('GMAIL_USER') || null,
      clientId: texto('GMAIL_CLIENT_ID') || null,
      clientSecret: texto('GMAIL_CLIENT_SECRET') || null,
      refreshToken: texto('GMAIL_REFRESH_TOKEN') || null,
    },
  },

  r2: {
    accountId: r2AccountId,
    accessKeyId: texto('R2_ACCESS_KEY_ID') || null,
    secretAccessKey: texto('R2_SECRET_ACCESS_KEY') || null,
    bucket: texto('R2_BUCKET') || null,
    endpoint: r2Endpoint,
    region: texto('R2_REGION') || 'auto',
    presignExpires: numero('R2_PRESIGN_EXPIRES', 300),
  },

  negocio: {
    cuponVigenciaDias: numero('CUPON_VIGENCIA_DIAS', 5),
    cuponUmbralRecordatorioDias: numero('CUPON_UMBRAL_RECORDATORIO_DIAS', 5),
    tokenRecuperacionMinutos: numero('TOKEN_RECUPERACION_MINUTOS', 30),
    codigoRecuperacionIntentos: numero('CODIGO_RECUPERACION_INTENTOS', 5),
    codigoRecuperacionReenvioSegundos: numero(
      'CODIGO_RECUPERACION_REENVIO_SEGUNDOS',
      60
    ),
  },
};

// Banderas utiles para health checks o diagnosticos, sin exponer credenciales.
env.r2.configurado = Boolean(
  env.r2.accessKeyId &&
  env.r2.secretAccessKey &&
  env.r2.bucket &&
  env.r2.endpoint
);

const mailPassPlaceholder =
  !env.mail.pass || env.mail.pass === '********' || env.mail.pass === 'cambiar';
const mailHostPlaceholder =
  !env.mail.host || env.mail.host === 'smtp.ejemplo.com';

const smtpConfigurado = Boolean(
  env.mail.host &&
    env.mail.user &&
    env.mail.pass &&
    !mailPassPlaceholder &&
    !mailHostPlaceholder
);
const gmailConfigurado = Boolean(
  env.mail.gmail.user &&
    env.mail.gmail.clientId &&
    env.mail.gmail.clientSecret &&
    env.mail.gmail.refreshToken
);

env.mail.configurado =
  env.mail.transport === 'json' ||
  (env.mail.provider === 'gmailapi' ? gmailConfigurado : smtpConfigurado);

if (!env.mail.configurado) {
  const variables =
    env.mail.provider === 'gmailapi'
      ? 'GMAIL_USER/GMAIL_CLIENT_ID/GMAIL_CLIENT_SECRET/GMAIL_REFRESH_TOKEN'
      : 'MAIL_HOST/MAIL_USER/MAIL_PASS';
  console.warn(
    `[env] Aviso: correo no configurado para el proveedor "${env.mail.provider}" (${variables}). ` +
      'Las notificaciones por correo no se enviaran hasta completar esas variables.'
  );
}

export default env;
