import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventsService } from './services/events.service';
import { EventsController } from './controllers/events.controller';
import { Event } from './entities/event.entity';
import { EventRegistration } from './entities/event-registration.entity';
import { MeetingsModule } from '../meetings/meetings.module';
import { CoursesModule } from '../courses/courses.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Event, EventRegistration]),
    MeetingsModule,
    CoursesModule, // Import to use SpacesService
  ],
  controllers: [EventsController],
  providers: [EventsService],
  exports: [EventsService],
})
export class EventsModule {}


