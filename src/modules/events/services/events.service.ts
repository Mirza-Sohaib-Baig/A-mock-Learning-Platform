import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { Event, EventFormat, EventStatus } from '../entities/event.entity';
import { EventRegistration, EventRegistrationStatus } from '../entities/event-registration.entity';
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
      format: dto.format ?? EventFormat.ONLINE,
      stripePriceId: dto.stripePriceId ?? null,
    });
    const saved = await this.repo.save(entity);
    return this.map(saved, 0); // New events have no registrations
  }

  async register(eventId: string, userId: string): Promise<EventResponseDto> {
    const event = await this.repo.findOne({ where: { id: eventId } });
    if (!event) {
      throw new NotFoundException('Event not found');
    }

    if (event.status === EventStatus.CANCELLED) {
      throw new BadRequestException('Cannot register for a cancelled event');
    }

    if (event.endTime < new Date()) {
      throw new BadRequestException('Cannot register for an event that has already ended');
    }

    const existing = await this.regRepo.findOne({
      where: { eventId, userId },
    });

    if (existing && existing.status !== EventRegistrationStatus.CANCELLED) {
      throw new ConflictException('User is already registered for this event');
    }

    const registeredCount = await this.regRepo.count({
      where: {
        eventId,
        status: EventRegistrationStatus.REGISTERED,
      },
    });

    if (event.capacity != null && registeredCount >= event.capacity) {
      throw new ConflictException('Event is full');
    }

    if (existing) {
      existing.status = EventRegistrationStatus.REGISTERED;
      existing.attendedAt = null;
      await this.regRepo.save(existing);
    } else {
      const registration = this.regRepo.create({
        eventId,
        userId,
        status: EventRegistrationStatus.REGISTERED,
      });
      await this.regRepo.save(registration);
    }

    return this.findOne(eventId, userId);
  }

  async findOne(id: string, userId?: string): Promise<EventResponseDto> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) throw new NotFoundException('Event not found');
    
    // Count registered users
    const registeredCount = await this.regRepo.count({
      where: { 
        eventId: id, 
        status: EventRegistrationStatus.REGISTERED 
      },
    });
    
    const dto = this.map(entity, registeredCount);
    
    // If authenticated, check user's registration status
    if (userId) {
      const registration = await this.regRepo.findOne({
        where: { eventId: id, userId },
      });
      
      return {
        ...dto,
        registrationStatus: registration?.status ?? null,
        isRegistered: registration ? true : false,
      };
    }
    
    return dto;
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

    // Count registrations for all events (for seat tracking)
    let countMap = new Map<string, number>();
    if (events.length > 0) {
      const eventIds = events.map(e => e.id);
      
      // Count registered users per event (excluding cancelled/waitlisted)
      const registrationCounts = await this.regRepo
        .createQueryBuilder('er')
        .select('er.eventId', 'eventId')
        .addSelect('COUNT(*)', 'count')
        .where('er.eventId IN (:...eventIds)', { eventIds })
        .andWhere('er.status = :status', { status: EventRegistrationStatus.REGISTERED })
        .groupBy('er.eventId')
        .getRawMany();

      countMap = new Map(
        registrationCounts.map(r => [r.eventId, parseInt(r.count, 10)])
      );
    }

    // If authenticated, load user's registrations separately and merge
    if (params.userId && events.length > 0) {
      const eventIds = events.map(e => e.id);
      const registrations = await this.regRepo.find({
        where: { eventId: In(eventIds), userId: params.userId },
      });

      const regMap = new Map(registrations.map(r => [r.eventId, r]));

      return events.map(event => {
        const registeredCount = countMap.get(event.id) || 0;
        const dto = this.map(event, registeredCount);
        const reg = regMap.get(event.id);
        return {
          ...dto,
          registrationStatus: reg?.status ?? null,
          isRegistered: reg ? true : false,
        };
      });
    }

    // Guest/no user: simple fetch with seat counts
    return events.map(event => {
      const registeredCount = countMap.get(event.id) || 0;
      return this.map(event, registeredCount);
    });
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
    
    // Count registered users
    const registeredCount = await this.regRepo.count({
      where: { 
        eventId: id, 
        status: EventRegistrationStatus.REGISTERED 
      },
    });
    
    return this.map(saved, registeredCount);
  }

  async remove(id: string): Promise<void> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) return;
    await this.repo.remove(entity);
  }

  private map = (e: Event, registeredCount: number = 0): EventResponseDto => {
    const seatsRemaining = e.capacity != null 
      ? Math.max(0, e.capacity - registeredCount)
      : null;
    const isFull = e.capacity != null ? seatsRemaining === 0 : false;

    return {
      id: e.id,
      title: e.title,
      description: e.description ?? null,
      type: e.type,
      hostId: e.hostId ?? null,
      hostName: e.hostName,
      hostRole: e.hostRole,
      meetingLink: e.meetingLink ?? null,
      imageUrl: e.imageUrl ?? null,
      stripePriceId: e.stripePriceId ?? null,
      startTime: e.startTime.toISOString(),
      endTime: e.endTime.toISOString(),
      capacity: e.capacity ?? null,
      seatsRemaining,
      isFull,
      priceCents: e.priceCents ?? null,
      currency: e.currency,
      registrationRequired: e.registrationRequired,
      visibility: e.visibility,
      status: e.status,
      format: e.format,
      createdAt: e.createdAt.toISOString(),
      updatedAt: e.updatedAt.toISOString(),
    };
  };
}


