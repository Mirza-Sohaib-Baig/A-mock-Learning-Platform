import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  UseGuards,
  Request,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { WebinarsService } from '../services/webinars.service';
import { CreateWebinarDto } from '../dto/create-webinar.dto';
import { UpdateWebinarDto } from '../dto/update-webinar.dto';
import { WebinarResponseDto } from '../dto/webinar-response.dto';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { Role } from '../../../common/enums/role.enum';

@ApiTags('Webinars')
@Controller('webinars')
export class WebinarsController {
  constructor(private readonly webinarsService: WebinarsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Instructor, Role.Editor)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new webinar' })
  @ApiResponse({ status: 201, description: 'Webinar created successfully', type: WebinarResponseDto })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 403, description: 'Forbidden - Insufficient permissions' })
  @ApiResponse({ status: 404, description: 'Instructor not found' })
  create(@Body() createWebinarDto: CreateWebinarDto, @Request() req: any) {
    const userId = req?.user?.userId;
    return this.webinarsService.create(createWebinarDto, userId);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get all webinars' })
  @ApiResponse({ status: 200, description: 'Webinars retrieved successfully', type: [WebinarResponseDto] })
  findAll(@Request() req?: any) {
    const userId = req?.user?.userId;
    return this.webinarsService.findAll(userId);
  }

  @Get(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Get a webinar by ID' })
  @ApiParam({ name: 'id', description: 'Webinar ID' })
  @ApiResponse({ status: 200, description: 'Webinar retrieved successfully', type: WebinarResponseDto })
  @ApiResponse({ status: 404, description: 'Webinar not found' })
  findOne(@Param('id') id: string, @Request() req?: any) {
    const userId = req?.user?.userId;
    return this.webinarsService.findOne(id, userId);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Instructor, Role.Editor)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Update a webinar' })
  @ApiParam({ name: 'id', description: 'Webinar ID' })
  @ApiResponse({ status: 200, description: 'Webinar updated successfully', type: WebinarResponseDto })
  @ApiResponse({ status: 404, description: 'Webinar not found' })
  update(@Param('id') id: string, @Body() updateWebinarDto: UpdateWebinarDto) {
    return this.webinarsService.update(id, updateWebinarDto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.Admin, Role.SuperAdmin, Role.Instructor, Role.Editor)
  @ApiBearerAuth()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a webinar' })
  @ApiParam({ name: 'id', description: 'Webinar ID' })
  @ApiResponse({ status: 204, description: 'Webinar deleted successfully' })
  @ApiResponse({ status: 404, description: 'Webinar not found' })
  remove(@Param('id') id: string) {
    return this.webinarsService.remove(id);
  }
}


