import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import type { Environment } from '../config/environment.js';
import { readSessionToken, sessionCookieName } from './session-cookie.js';
import { SessionService } from './sessions.service.js';

export type SessionUser = NonNullable<
  Awaited<ReturnType<SessionService['validate']>>
>;

export type AuthenticatedRequest = Request & {
  user: SessionUser;
};

@Injectable()
export class SessionAuthGuard implements CanActivate {
  constructor(
    @Inject(SessionService)
    private readonly sessions: SessionService,
    @Inject(ConfigService)
    private readonly config: ConfigService<Environment>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: SessionUser }>();

    const environment = this.config.getOrThrow('NODE_ENV', {
      infer: true,
    });

    const token = readSessionToken(request, sessionCookieName(environment));

    const user = await this.sessions.validate(token);

    if (!user) {
      throw new UnauthorizedException('Authentication required.');
    }

    request.user = user;

    return true;
  }
}
