import type { Request } from 'express';
import type { Environment } from '../config/environment.js';

export function sessionCookieName(
  environment: Environment['NODE_ENV'],
): string {
  return environment === 'production'
    ? '__Host-rideops_session'
    : 'rideops_session';
}

export function readSessionToken(request: Request, cookieName: string): string {
  const cookies: unknown = request.cookies;

  if (typeof cookies !== 'object' || cookies === null) {
    return '';
  }

  const token: unknown = (cookies as Record<string, unknown>)[cookieName];

  return typeof token === 'string' ? token : '';
}
