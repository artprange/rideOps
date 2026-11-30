import {
  Body,
  Controller,
  ForbiddenException,
  Get,
  Header,
  HttpCode,
  Inject,
  Post,
  Req,
  Res,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { CookieOptions, Request, Response } from 'express';
import type { Environment } from '../config/environment.js';
import { AuthService } from './auth.service.js';
import { LoginDto } from './dto/login.dto.js';
import { RegisterDto } from './dto/register.dto.js';
import { SessionService } from './sessions.service.js';

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(AuthService)
    private readonly auth: AuthService,
    @Inject(SessionService)
    private readonly sessions: SessionService,
    @Inject(ConfigService)
    private readonly config: ConfigService<Environment>,
  ) {}

  @Post('register')
  @Header('Cache-Control', 'no-store')
  register(@Body() input: RegisterDto, @Req() request: Request) {
    this.checkMutationRequest(request);

    return this.auth.register(input);
  }

  @Post('login')
  @HttpCode(200)
  @Header('Cache-Control', 'no-store')
  async login(
    @Body() input: LoginDto,
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.checkMutationRequest(request);

    const user = await this.auth.authenticate(input);

    // Replace any session supplied by this browser after successful login.
    await this.sessions.revoke(this.readToken(request));

    const session = await this.sessions.create(user.id);

    response.cookie(this.cookieName(), session.token, {
      ...this.cookieOptions(),
      expires: session.expiresAt,
    });

    return user;
  }

  @Get('me')
  @Header('Cache-Control', 'no-store')
  async me(@Req() request: Request) {
    const user = await this.sessions.validate(this.readToken(request));

    if (!user) {
      throw new UnauthorizedException('Authentication required.');
    }

    return user;
  }

  @Post('logout')
  @HttpCode(204)
  @Header('Cache-Control', 'no-store')
  async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    this.checkMutationRequest(request);

    await this.sessions.revoke(this.readToken(request));

    response.clearCookie(this.cookieName(), this.cookieOptions());
  }

  private checkMutationRequest(request: Request): void {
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
  }

  private cookieName(): string {
    return this.isProduction()
      ? '__Host-rideops_session'
      : 'rideops_session';
  }

  private cookieOptions(): CookieOptions {
    return {
      httpOnly: true,
      secure: this.isProduction(),
      sameSite: 'lax',
      path: '/',
    };
  }

  private isProduction(): boolean {
    return (
      this.config.getOrThrow('NODE_ENV', { infer: true }) === 'production'
    );
  }

  private readToken(request: Request): string {
    const cookies: unknown = request.cookies;

    if (typeof cookies !== 'object' || cookies === null) {
      return '';
    }

    const token: unknown = (
      cookies as Record<string, unknown>
    )[this.cookieName()];

    return typeof token === 'string' ? token : '';
  }
}