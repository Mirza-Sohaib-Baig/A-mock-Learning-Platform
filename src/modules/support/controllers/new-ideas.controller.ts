import {
  Controller,
  Get,
  Post,
  Body,
  Query,
  Request,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { NewIdeasService } from '../services/new-ideas.service';
import { CreateNewIdeaDto } from '../dto/create-new-idea.dto';
import { IdeaStatus } from '../entities/new-idea.entity';

interface AuthenticatedRequest extends Request {
  user?: {
    userId: string;
    [key: string]: any;
  };
}

@Controller('support/ideas')
export class NewIdeasController {
  constructor(private readonly newIdeasService: NewIdeasService) {}

  @Post()
  @UseGuards(JwtAuthGuard)
  async create(
    @Body() dto: CreateNewIdeaDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const userId = req.user?.userId;
    return this.newIdeasService.create(dto, userId);
  }

  @Get()
  @UseGuards(JwtAuthGuard)
  async findAll(
    @Query('importance_level') importanceLevel?: string,
    @Query('status') status?: IdeaStatus,
    @Query('limit') limit?: string,
    @Query('offset') offset?: string,
  ) {
    return this.newIdeasService.findAll(
      importanceLevel,
      status,
      limit ? parseInt(limit, 10) : undefined,
      offset ? parseInt(offset, 10) : undefined,
    );
  }
}

