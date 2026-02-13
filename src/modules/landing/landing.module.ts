import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { LandingController } from './landing.controller';

@Module({
  imports: [UsersModule],
  controllers: [LandingController],
})
export class LandingModule {}
