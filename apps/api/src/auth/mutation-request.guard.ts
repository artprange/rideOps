import { ForbiddenException, Inject, Injectable } from '@nestjs/common';
import type { CanActivate, ExecutionContext } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request } from 'express';
import type { Environment } from '../config/environment.js';

@Injectable()
export class MutationRequestGuard implements CanActivate {
  constructor(
    @Inject(ConfigService)
    private readonly config: ConfigService<Environment>,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();

    if (['GET', 'HEAD', 'OPTIONS'].includes(request.method)) {
      return true;
    }

    if (request.get('X-RideOps-Request') !== '1') {
      throw new ForbiddenException('Required request header is missing.');
    }

    const origin = request.get('Origin');
    const allowedOrigin = this.config.getOrThrow('WEB_ORIGIN', {
      infer: true,
    });

    if (origin !== undefined && origin !== allowedOrigin) {
      throw new ForbiddenException('Request origin is not allowed.');
    }

    return true;
  }
}
