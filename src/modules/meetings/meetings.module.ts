import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ZoomService } from './services/zoom.service';
import { MicrosoftTeamsService } from './services/microsoft-teams.service';

@Module({
  imports: [ConfigModule],
  providers: [ZoomService, MicrosoftTeamsService],
  exports: [ZoomService, MicrosoftTeamsService],
})
export class MeetingsModule {}


