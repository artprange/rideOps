import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { PasswordService } from './password.service.js';
import { SessionService } from './sessions.service.js';
import { SessionAuthGuard } from './session-auth.guard.js';
import { MutationRequestGuard } from './mutation-request.guard.js';

@Module({
  imports: [DatabaseModule],
  controllers: [AuthController],
  providers: [
    AuthService,
    PasswordService,
    SessionService,
    SessionAuthGuard,
    MutationRequestGuard,
  ],
  exports: [SessionAuthGuard, SessionService, MutationRequestGuard],
})
export class AuthModule {}
