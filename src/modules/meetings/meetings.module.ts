import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GoogleMeetService } from './services/google-meet.service';
import { MicrosoftTeamsService } from './services/microsoft-teams.service';

@Module({
  imports: [ConfigModule],
  providers: [GoogleMeetService, MicrosoftTeamsService],
  exports: [GoogleMeetService, MicrosoftTeamsService],
})
export class MeetingsModule {}


