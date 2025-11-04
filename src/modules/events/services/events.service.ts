import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Event } from '../entities/event.entity';
import { CreateEventDto } from '../dto/create-event.dto';
import { UpdateEventDto } from '../dto/update-event.dto';
import { EventResponseDto } from '../dto/event-response.dto';

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(Event)
    private readonly repo: Repository<Event>,
  ) {}

  async create(dto: CreateEventDto): Promise<EventResponseDto> {
    const entity = this.repo.create({
      ...dto,
      startTime: new Date(dto.startTime),
      endTime: new Date(dto.endTime),
      currency: dto.currency ?? 'USD',
      registrationRequired: dto.registrationRequired ?? true,
    });
    const saved = await this.repo.save(entity);
    return this.map(saved);
  }

  async findOne(id: string): Promise<EventResponseDto> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) throw new NotFoundException('Event not found');
    return this.map(entity);
  }

  async list(params: { type?: string; hostRole?: string; status?: string; q?: string; limit?: number; offset?: number }): Promise<EventResponseDto[]> {
    const qb = this.repo.createQueryBuilder('e').orderBy('e.start_time', 'ASC');

    if (params.type) qb.andWhere('e.type = :type', { type: params.type });
    if (params.hostRole) qb.andWhere('e.host_role = :hostRole', { hostRole: params.hostRole });
    if (params.status) qb.andWhere('e.status = :status', { status: params.status });
    if (params.q) qb.andWhere(`LOWER(e.title || ' ' || COALESCE(e.description, '')) LIKE :q`, { q: `%${params.q.toLowerCase()}%` });

    qb.take(params.limit ?? 20).skip(params.offset ?? 0);
    const list = await qb.getMany();
    return list.map(this.map);
  }

  async update(id: string, dto: UpdateEventDto): Promise<EventResponseDto> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) throw new NotFoundException('Event not found');

    Object.assign(entity, {
      ...dto,
      startTime: dto.startTime ? new Date(dto.startTime) : entity.startTime,
      endTime: dto.endTime ? new Date(dto.endTime) : entity.endTime,
    });

    const saved = await this.repo.save(entity);
    return this.map(saved);
  }

  async remove(id: string): Promise<void> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) return;
    await this.repo.remove(entity);
  }

  private map = (e: Event): EventResponseDto => ({
    id: e.id,
    title: e.title,
    description: e.description ?? null,
    type: e.type,
    hostId: e.hostId ?? null,
    hostName: e.hostName,
    hostRole: e.hostRole,
    meetingLink: e.meetingLink ?? null,
    startTime: e.startTime.toISOString(),
    endTime: e.endTime.toISOString(),
    capacity: e.capacity ?? null,
    priceCents: e.priceCents ?? null,
    currency: e.currency,
    registrationRequired: e.registrationRequired,
    visibility: e.visibility,
    status: e.status,
    createdAt: e.createdAt.toISOString(),
    updatedAt: e.updatedAt.toISOString(),
  });
}


