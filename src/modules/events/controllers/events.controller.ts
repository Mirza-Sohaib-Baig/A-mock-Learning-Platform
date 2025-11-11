import { Controller, Get, Post, Param, Body, Query, Patch, Delete, Request, UseGuards } from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';
import { EventsService } from '../services/events.service';
import { CreateEventDto } from '../dto/create-event.dto';
import { UpdateEventDto } from '../dto/update-event.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { Role } from '../../../common/enums/role.enum';

@ApiTags('Events')
@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Instructor, Role.Editor)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Create a new event' })
  @ApiResponse({ status: 201, description: 'Event created successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  create(@Body() dto: CreateEventDto, @Request() req: any) {
    const userId = req?.user?.userId;
    return this.eventsService.create(dto, userId);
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


