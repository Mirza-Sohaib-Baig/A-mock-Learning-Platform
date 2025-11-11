import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WebinarsController } from './controllers/webinars.controller';
import { WebinarsService } from './services/webinars.service';
import { Webinar } from '../learner/entities/webinar.entity';
import { WebinarRegistration } from '../learner/entities/webinar-registration.entity';
import { User } from '../users/entities/user.entity';
import { MeetingsModule } from '../meetings/meetings.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Webinar, WebinarRegistration, User]),
    MeetingsModule,
  ],
  controllers: [WebinarsController],
  providers: [WebinarsService],
  exports: [WebinarsService],
})
export class WebinarsModule {}


