import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import { PasswordService } from './password.service.js';
import { SessionService } from './sessions.service.js';
import { SessionAuthGuard } from './session-auth.guard.js';

@Module({
  imports: [DatabaseModule],
  controllers: [AuthController],
  providers: [AuthService, PasswordService, SessionService, SessionAuthGuard],
  exports: [SessionAuthGuard, SessionService],
})
export class AuthModule {}
