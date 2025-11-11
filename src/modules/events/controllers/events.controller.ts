import { Controller, Get, Post, Param, Body, Query, Patch, Delete, Request, UnauthorizedException } from '@nestjs/common';
import { EventsService } from '../services/events.service';
import { CreateEventDto } from '../dto/create-event.dto';
import { UpdateEventDto } from '../dto/update-event.dto';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  create(@Body() dto: CreateEventDto) {
    return this.eventsService.create(dto);
  }

  @Post(':id/registrations')
  register(@Param('id') id: string, @Request() req: any) {
    const userId = req?.user?.userId as string | undefined;
    if (!userId) {
      throw new UnauthorizedException('Authentication required');
    }
    return this.eventsService.register(id, userId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @Request() req?: any) {
    const userId = req?.user?.userId as string | undefined;
    return this.eventsService.findOne(id, userId);
  }

  @Get()
  list(
    @Query('type') type?: string,
    @Query('hostRole') hostRole?: string,
    @Query('status') status?: string,
    @Query('q') q?: string,
    @Query('limit') limit?: number,
    @Query('offset') offset?: number,
    @Query('upcoming') upcoming?: string,
    @Request() req?: any,
  ) {
    const userId = req?.user?.userId as string | undefined;
    const upcomingFlag = upcoming === 'true';
    return this.eventsService.list({ type, hostRole, status, q, limit: limit ? Number(limit) : undefined, offset: offset ? Number(offset) : undefined, userId, upcoming: upcomingFlag });
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateEventDto) {
    return this.eventsService.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.eventsService.remove(id);
  }
}


