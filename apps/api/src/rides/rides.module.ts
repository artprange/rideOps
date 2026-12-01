import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { RideAccessService } from './ride-access.service.js';

@Module({
  imports: [DatabaseModule],
  providers: [RideAccessService],
  exports: [RideAccessService],
})
export class RidesModule {}
