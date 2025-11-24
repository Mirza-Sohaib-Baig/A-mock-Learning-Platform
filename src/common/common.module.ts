import { Module, Global } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TimezoneService } from './services/timezone.service';
import { TimezoneInterceptor } from './interceptors/timezone.interceptor';
import { UserProfile } from '../modules/users/entities/user-profile.entity';

@Global()
@Module({
  imports: [TypeOrmModule.forFeature([UserProfile])],
  providers: [TimezoneService, TimezoneInterceptor],
  exports: [TimezoneService, TimezoneInterceptor],
})
export class CommonModule {}

