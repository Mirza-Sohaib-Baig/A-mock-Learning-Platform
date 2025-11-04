import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Event } from '../entities/event.entity';
import { EventRegistration } from '../entities/event-registration.entity';
import { CreateEventDto } from '../dto/create-event.dto';
import { UpdateEventDto } from '../dto/update-event.dto';
import { EventResponseDto } from '../dto/event-response.dto';

@Injectable()
export class EventsService {
  constructor(
    @InjectRepository(Event)
    private readonly repo: Repository<Event>,
    @InjectRepository(EventRegistration)
    private readonly regRepo: Repository<EventRegistration>,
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

  async list(params: { type?: string; hostRole?: string; status?: string; q?: string; limit?: number; offset?: number; userId?: string; upcoming?: boolean; }): Promise<EventResponseDto[]> {
    const qb = this.repo.createQueryBuilder('e').orderBy('e.start_time', 'ASC');

    if (params.type) qb.andWhere('e.type = :type', { type: params.type });
    if (params.hostRole) qb.andWhere('e.host_role = :hostRole', { hostRole: params.hostRole });
    if (params.status) qb.andWhere('e.status = :status', { status: params.status });
    if (params.q) qb.andWhere(`LOWER(e.title || ' ' || COALESCE(e.description, '')) LIKE :q`, { q: `%${params.q.toLowerCase()}%` });
    if (params.upcoming === true) qb.andWhere('e.start_time >= NOW()');

    qb.take(params.limit ?? 20).skip(params.offset ?? 0);

    const events = await qb.getMany();

    // If authenticated, load registrations separately and merge
    if (params.userId && events.length > 0) {
      const eventIds = events.map(e => e.id);
      const registrations = await this.regRepo.find({
        where: { eventId: In(eventIds), userId: params.userId },
      });

      const regMap = new Map(registrations.map(r => [r.eventId, r]));

      return events.map(event => {
        const dto = this.map(event);
        const reg = regMap.get(event.id);
        return {
          ...dto,
          registrationStatus: reg?.status ?? null,
          isRegistered: reg ? true : false,
        };
      });
    }

    // Guest/no user: simple fetch
    return events.map(this.map);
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


