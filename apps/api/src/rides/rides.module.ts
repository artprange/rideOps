import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DatabaseModule } from '../database/database.module.js';
import { RideAccessService } from './ride-access.service.js';
import { RidesController } from './rides.controller.js';

@Module({
  imports: [DatabaseModule, AuthModule],
  controllers: [RidesController],
  providers: [RideAccessService],
  exports: [RideAccessService],
})
export class RidesModule {}
