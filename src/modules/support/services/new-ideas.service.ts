import { Injectable, Logger, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NewIdea, IdeaStatus } from '../entities/new-idea.entity';
import { CreateNewIdeaDto } from '../dto/create-new-idea.dto';
import { NewIdeaResponseDto } from '../dto/new-idea-response.dto';

@Injectable()
export class NewIdeasService {
  private readonly logger = new Logger(NewIdeasService.name);

  constructor(
    @InjectRepository(NewIdea)
    private readonly ideaRepository: Repository<NewIdea>,
  ) {}

  async create(
    dto: CreateNewIdeaDto,
    userId?: string,
  ): Promise<NewIdeaResponseDto> {
    const idea = this.ideaRepository.create({
      ...dto,
      userId: userId || null,
      status: IdeaStatus.SUBMITTED,
    });

    const saved = await this.ideaRepository.save(idea);
    this.logger.log(
      `New idea submitted: ${saved.ideaId} (importance: ${saved.importanceLevel})`,
    );
    return this.map(saved);
  }

  async findAll(
    importanceLevel?: string,
    status?: IdeaStatus,
    limit?: number,
    offset?: number,
  ): Promise<{ ideas: NewIdeaResponseDto[]; total: number }> {
    const qb = this.ideaRepository
      .createQueryBuilder('idea')
      .orderBy('idea.createdAt', 'DESC');

    if (importanceLevel) {
      qb.where('idea.importanceLevel = :importanceLevel', { importanceLevel });
    }

    if (status) {
      qb.andWhere('idea.status = :status', { status });
    }

    const total = await qb.getCount();

    if (limit !== undefined) {
      qb.take(limit);
    }
    if (offset !== undefined) {
      qb.skip(offset);
    }

    const ideas = await qb.getMany();
    return {
      ideas: ideas.map((i) => this.map(i)),
      total,
    };
  }

  async findOne(id: string): Promise<NewIdeaResponseDto> {
    const idea = await this.ideaRepository.findOne({ where: { ideaId: id } });
    if (!idea) {
      throw new NotFoundException('Idea not found');
    }
    return this.map(idea);
  }

  private map(idea: NewIdea): NewIdeaResponseDto {
    return {
      ideaId: idea.ideaId,
      userId: idea.userId || null,
      email: idea.email || null,
      whatToDo: idea.whatToDo,
      howItHelps: idea.howItHelps,
      importanceLevel: idea.importanceLevel,
      status: idea.status,
      createdAt: idea.createdAt,
      updatedAt: idea.updatedAt,
    };
  }
}
