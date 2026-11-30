export interface Environment {
  PORT: number;
  POSTGRES_HOST: string;
  POSTGRES_PORT: number;
  POSTGRES_USER: string;
  POSTGRES_PASSWORD: string;
  POSTGRES_DB: string;
  NODE_ENV: 'development' | 'test' | 'production';
  WEB_ORIGIN: string;
}

function required(values: Record<string, unknown>, key: string): string {
  const value = values[key];

  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`${key} must be configured`);
  }

  return value;
}

function port(value: unknown, key: string): number {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    throw new Error(`${key} must be an integer port`);
  }

  const parsed = Number(value);

  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`${key} must be between 1 and 65535`);
  }

  return parsed;
}

export function validateEnvironment(
  values: Record<string, unknown>,
): Environment {
  const nodeEnv = values.NODE_ENV ?? 'development';

  if (
    nodeEnv !== 'development' &&
    nodeEnv !== 'test' &&
    nodeEnv !== 'production'
  ) {
    throw new Error('NODE_ENV must be development, test, or production');
  }

  const webOrigin =
    values.WEB_ORIGIN ??
    (nodeEnv === 'production' ? undefined : 'http://localhost:5173');

  if (typeof webOrigin !== 'string') {
    throw new Error('WEB_ORIGIN must be configured');
  }

  let parsedOrigin: URL;

  try {
    parsedOrigin = new URL(webOrigin);
  } catch {
    throw new Error('WEB_ORIGIN must be a valid HTTP or HTTPS origin');
  }

  if (
    !['http:', 'https:'].includes(parsedOrigin.protocol) ||
    parsedOrigin.origin !== webOrigin
  ) {
    throw new Error('WEB_ORIGIN must contain only scheme, hostname, and port');
  }

  if (nodeEnv === 'production' && parsedOrigin.protocol !== 'https:') {
    throw new Error('WEB_ORIGIN must use HTTPS in production');
  }

  return {
    NODE_ENV: nodeEnv,
    WEB_ORIGIN: webOrigin,
    PORT: port(values.PORT ?? '3000', 'PORT'),
    POSTGRES_HOST: required(
      { POSTGRES_HOST: '127.0.0.1', ...values },
      'POSTGRES_HOST',
    ),
    POSTGRES_PORT: port(values.POSTGRES_PORT, 'POSTGRES_PORT'),
    POSTGRES_USER: required(values, 'POSTGRES_USER'),
    POSTGRES_PASSWORD: required(values, 'POSTGRES_PASSWORD'),
    POSTGRES_DB: required(values, 'POSTGRES_DB'),
  };
}
