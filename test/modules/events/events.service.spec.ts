import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { EventsService } from '../../../src/modules/events/services/events.service';
import {
  Event,
  EventType,
  HostRole,
  EventStatus,
  EventVisibility,
  EventFormat,
} from '../../../src/modules/events/entities/event.entity';
import {
  EventRegistration,
  EventRegistrationStatus,
} from '../../../src/modules/events/entities/event-registration.entity';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { CreateEventDto } from '../../../src/modules/events/dto/create-event.dto';
import { UpdateEventDto } from '../../../src/modules/events/dto/update-event.dto';
import { NotFoundException } from '@nestjs/common';

describe('EventsService', () => {
  let service: EventsService;
  let eventRepository: jest.Mocked<Repository<Event>>;
  let registrationRepository: jest.Mocked<Repository<EventRegistration>>;

  const futureStart = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);
  const futureEnd = new Date(futureStart.getTime() + 60 * 60 * 1000);
  const futureStartISO = futureStart.toISOString();
  const futureEndISO = futureEnd.toISOString();

  const mockEvent: Partial<Event> = {
    id: '550e8400-e29b-41d4-a716-446655440001',
    title: 'Webinar: Introduction to TypeScript',
    description: 'Learn the basics of TypeScript',
    type: EventType.WEBINAR,
    hostId: 'a2d137c5-135d-4aaf-ac78-435ccb446054',
    hostName: 'John Doe',
    hostRole: HostRole.INSTRUCTOR,
    meetingLink: 'https://meet.example.com/typescript',
    imageUrl: null,
    stripePriceId: 'price_1SQssLLv5NejGO8GwjMIrVyv',
    startTime: new Date(futureStartISO),
    endTime: new Date(futureEndISO),
    capacity: 100,
    priceCents: 2500,
    currency: 'USD',
    registrationRequired: true,
    visibility: EventVisibility.PUBLIC,
    status: EventStatus.PUBLISHED,
    format: EventFormat.ONLINE,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockQueryBuilder = {
    orderBy: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    take: jest.fn().mockReturnThis(),
    skip: jest.fn().mockReturnThis(),
    getMany: jest.fn(),
  };

  const mockRegistrationQueryBuilder = {
    select: jest.fn().mockReturnThis(),
    addSelect: jest.fn().mockReturnThis(),
    where: jest.fn().mockReturnThis(),
    andWhere: jest.fn().mockReturnThis(),
    groupBy: jest.fn().mockReturnThis(),
    getRawMany: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EventsService,
        {
          provide: getRepositoryToken(Event),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            findOne: jest.fn(),
            remove: jest.fn(),
            createQueryBuilder: jest.fn(() => mockQueryBuilder),
          },
        },
        {
          provide: getRepositoryToken(EventRegistration),
          useValue: {
            find: jest.fn(),
            findOne: jest.fn(),
            count: jest.fn(),
            createQueryBuilder: jest.fn(() => mockRegistrationQueryBuilder),
            create: jest.fn(),
            save: jest.fn(),
          },
        },
      ],
    }).compile();

    service = module.get<EventsService>(EventsService);
    eventRepository = module.get<Repository<Event>>(
      getRepositoryToken(Event),
    ) as jest.Mocked<Repository<Event>>;
    registrationRepository = module.get<Repository<EventRegistration>>(
      getRepositoryToken(EventRegistration),
    ) as jest.Mocked<Repository<EventRegistration>>;

    eventRepository.create.mockClear();
    eventRepository.save.mockClear();
    eventRepository.findOne.mockClear();
    eventRepository.remove.mockClear();
    eventRepository.createQueryBuilder.mockReturnValue(mockQueryBuilder as any);

    mockQueryBuilder.orderBy.mockClear();
    mockQueryBuilder.andWhere.mockClear();
    mockQueryBuilder.take.mockClear();
    mockQueryBuilder.skip.mockClear();
    mockQueryBuilder.getMany.mockReset();

    mockRegistrationQueryBuilder.select.mockClear();
    mockRegistrationQueryBuilder.addSelect.mockClear();
    mockRegistrationQueryBuilder.where.mockClear();
    mockRegistrationQueryBuilder.andWhere.mockClear();
    mockRegistrationQueryBuilder.groupBy.mockClear();
    mockRegistrationQueryBuilder.getRawMany.mockReset();

    registrationRepository.find.mockResolvedValue([]);
    registrationRepository.findOne.mockResolvedValue(null);
    registrationRepository.count.mockResolvedValue(0);
    registrationRepository.createQueryBuilder.mockClear();
    registrationRepository.createQueryBuilder.mockReturnValue(
      mockRegistrationQueryBuilder as any,
    );
    mockRegistrationQueryBuilder.getRawMany.mockResolvedValue([]);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create an event successfully', async () => {
      const createEventDto: CreateEventDto = {
        title: 'Webinar: Introduction to TypeScript',
        description: 'Learn the basics of TypeScript',
        type: EventType.WEBINAR,
        hostName: 'John Doe',
        hostRole: HostRole.INSTRUCTOR,
        startTime: futureStartISO,
        endTime: futureEndISO,
      };

      const createdEvent = {
        ...mockEvent,
        ...createEventDto,
        startTime: new Date(createEventDto.startTime),
        endTime: new Date(createEventDto.endTime),
      };
      const savedEvent = { ...createdEvent, id: 'new-id' };

      jest
        .spyOn(eventRepository, 'create')
        .mockReturnValue(createdEvent as Event);
      jest
        .spyOn(eventRepository, 'save')
        .mockResolvedValue(savedEvent as Event);

      const result = await service.create(createEventDto);

      expect(eventRepository.create).toHaveBeenCalledWith({
        ...createEventDto,
        startTime: new Date(createEventDto.startTime),
        endTime: new Date(createEventDto.endTime),
        currency: 'USD',
        registrationRequired: true,
        format: EventFormat.ONLINE,
        stripePriceId: null,
      });
      expect(eventRepository.save).toHaveBeenCalledWith(createdEvent);
      expect(result.id).toBe(savedEvent.id);
      expect(result.title).toBe(savedEvent.title);
    });

    it('should apply default currency and registrationRequired', async () => {
      const createEventDto: CreateEventDto = {
        title: 'Coaching Session',
        type: EventType.COACH,
        hostName: 'Jane Smith',
        hostRole: HostRole.INSTRUCTOR,
        startTime: futureStartISO,
        endTime: futureEndISO,
      };

      const createdEvent = {
        ...mockEvent,
        ...createEventDto,
        startTime: new Date(createEventDto.startTime),
        endTime: new Date(createEventDto.endTime),
      };
      jest
        .spyOn(eventRepository, 'create')
        .mockReturnValue(createdEvent as Event);
      jest
        .spyOn(eventRepository, 'save')
        .mockResolvedValue(createdEvent as Event);

      await service.create(createEventDto);

      expect(eventRepository.create).toHaveBeenCalledWith(
        expect.objectContaining({
          currency: 'USD',
          registrationRequired: true,
          format: EventFormat.ONLINE,
          stripePriceId: null,
        }),
      );
    });
  });

  describe('findOne', () => {
    it('should return an event by id', async () => {
      const eventId = '550e8400-e29b-41d4-a716-446655440001';
      jest
        .spyOn(eventRepository, 'findOne')
        .mockResolvedValue(mockEvent as Event);

      const result = await service.findOne(eventId);

      expect(eventRepository.findOne).toHaveBeenCalledWith({
        where: { id: eventId },
      });
      expect(result.id).toBe(mockEvent.id);
      expect(result.title).toBe(mockEvent.title);
    });

    it('should throw NotFoundException when event not found', async () => {
      const eventId = 'non-existent-id';
      jest.spyOn(eventRepository, 'findOne').mockResolvedValue(null);

      await expect(service.findOne(eventId)).rejects.toThrow(NotFoundException);
      expect(eventRepository.findOne).toHaveBeenCalledWith({
        where: { id: eventId },
      });
    });
  });

  describe('register', () => {
    const eventId = mockEvent.id as string;
    const userId = 'user-123';

    it('should register a user when seats are available', async () => {
      const registrationRecord = {
        id: 'reg-1',
        eventId,
        userId,
        status: EventRegistrationStatus.REGISTERED,
        registeredAt: new Date(),
        attendedAt: null,
        event: {} as Event,
        user: {} as any,
      } as unknown as EventRegistration;

      jest
        .spyOn(eventRepository, 'findOne')
        .mockResolvedValue(mockEvent as Event);
      registrationRepository.findOne
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce(registrationRecord);
      registrationRepository.count
        .mockResolvedValueOnce(0)
        .mockResolvedValueOnce(1);
      jest
        .spyOn(registrationRepository, 'create')
        .mockReturnValue(registrationRecord);
      jest
        .spyOn(registrationRepository, 'save')
        .mockResolvedValue(registrationRecord);

      const result = await service.register(eventId, userId);

      expect(eventRepository.findOne).toHaveBeenCalledWith({
        where: { id: eventId },
      });
      expect(registrationRepository.create).toHaveBeenCalledWith({
        eventId,
        userId,
        status: EventRegistrationStatus.REGISTERED,
      });
      expect(registrationRepository.save).toHaveBeenCalledWith(
        registrationRecord,
      );
      expect(result.isRegistered).toBe(true);
      expect(result.registrationStatus).toBe(
        EventRegistrationStatus.REGISTERED,
      );
    });

    it('should throw ConflictException when event is full', async () => {
      jest
        .spyOn(eventRepository, 'findOne')
        .mockResolvedValue(mockEvent as Event);
      registrationRepository.findOne.mockResolvedValue(null);
      registrationRepository.count.mockResolvedValue(mockEvent.capacity ?? 0);

      await expect(service.register(eventId, userId)).rejects.toThrow(
        ConflictException,
      );

      expect(registrationRepository.save).not.toHaveBeenCalled();
    });

    it('should throw ConflictException when user already registered', async () => {
      jest
        .spyOn(eventRepository, 'findOne')
        .mockResolvedValue(mockEvent as Event);
      registrationRepository.findOne.mockResolvedValue({
        id: 'reg-existing',
        eventId,
        userId,
        status: EventRegistrationStatus.REGISTERED,
        registeredAt: new Date(),
        attendedAt: null,
        event: {} as Event,
        user: {} as any,
      } as unknown as EventRegistration);

      await expect(service.register(eventId, userId)).rejects.toThrow(
        ConflictException,
      );
    });

    it('should throw BadRequestException when event is cancelled', async () => {
      jest.spyOn(eventRepository, 'findOne').mockResolvedValue({
        ...mockEvent,
        status: EventStatus.CANCELLED,
      } as Event);

      await expect(service.register(eventId, userId)).rejects.toThrow(
        BadRequestException,
      );
    });
  });

  describe('list', () => {
    it('should return all events when no filters provided', async () => {
      const events = [mockEvent, { ...mockEvent, id: '2' }];
      mockQueryBuilder.getMany.mockResolvedValue(events);

      const result = await service.list({});

      expect(eventRepository.createQueryBuilder).toHaveBeenCalledWith('e');
      expect(mockQueryBuilder.orderBy).toHaveBeenCalledWith(
        'e.start_time',
        'ASC',
      );
      expect(mockQueryBuilder.getMany).toHaveBeenCalled();
      expect(result).toHaveLength(2);
    });

    it('should filter events by type', async () => {
      const events = [mockEvent];
      mockQueryBuilder.getMany.mockResolvedValue(events);

      await service.list({ type: EventType.WEBINAR });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith('e.type = :type', {
        type: EventType.WEBINAR,
      });
    });

    it('should filter events by hostRole', async () => {
      const events = [mockEvent];
      mockQueryBuilder.getMany.mockResolvedValue(events);

      await service.list({ hostRole: HostRole.INSTRUCTOR });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'e.host_role = :hostRole',
        {
          hostRole: HostRole.INSTRUCTOR,
        },
      );
    });

    it('should filter events by status', async () => {
      const events = [mockEvent];
      mockQueryBuilder.getMany.mockResolvedValue(events);

      await service.list({ status: EventStatus.PUBLISHED });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'e.status = :status',
        {
          status: EventStatus.PUBLISHED,
        },
      );
    });

    it('should filter events by search query', async () => {
      const events = [mockEvent];
      mockQueryBuilder.getMany.mockResolvedValue(events);

      await service.list({ q: 'TypeScript' });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        expect.stringContaining('LIKE :q'),
        { q: '%typescript%' },
      );
    });

    it('should filter upcoming events', async () => {
      const events = [mockEvent];
      mockQueryBuilder.getMany.mockResolvedValue(events);

      await service.list({ upcoming: true });

      expect(mockQueryBuilder.andWhere).toHaveBeenCalledWith(
        'e.start_time >= NOW()',
      );
    });

    it('should apply pagination', async () => {
      const events = [mockEvent];
      mockQueryBuilder.getMany.mockResolvedValue(events);

      await service.list({ limit: 10, offset: 20 });

      expect(mockQueryBuilder.take).toHaveBeenCalledWith(10);
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(20);
    });

    it('should use default pagination values', async () => {
      const events = [mockEvent];
      mockQueryBuilder.getMany.mockResolvedValue(events);

      await service.list({});

      expect(mockQueryBuilder.take).toHaveBeenCalledWith(20);
      expect(mockQueryBuilder.skip).toHaveBeenCalledWith(0);
    });

    it('should include registration status for authenticated users', async () => {
      const userId = 'user-123';
      const events = [mockEvent];
      const registrations = [
        {
          eventId: mockEvent.id,
          userId,
          status: EventRegistrationStatus.REGISTERED,
        } as EventRegistration,
      ];

      mockQueryBuilder.getMany.mockResolvedValue(events);
      jest
        .spyOn(registrationRepository, 'find')
        .mockResolvedValue(registrations);

      const result = await service.list({ userId });

      expect(registrationRepository.find).toHaveBeenCalledWith({
        where: { eventId: In([mockEvent.id]), userId },
      });
      expect(result[0].registrationStatus).toBe(
        EventRegistrationStatus.REGISTERED,
      );
      expect(result[0].isRegistered).toBe(true);
    });

    it('should not include registration status for guest users', async () => {
      const events = [mockEvent];
      mockQueryBuilder.getMany.mockResolvedValue(events);

      const result = await service.list({});

      expect(registrationRepository.find).not.toHaveBeenCalled();
      expect(result[0].registrationStatus).toBeUndefined();
      expect(result[0].isRegistered).toBeUndefined();
    });

    it('should handle events with no registrations for authenticated users', async () => {
      const userId = 'user-123';
      const events = [mockEvent];

      mockQueryBuilder.getMany.mockResolvedValue(events);
      jest.spyOn(registrationRepository, 'find').mockResolvedValue([]);

      const result = await service.list({ userId });

      expect(result[0].registrationStatus).toBeNull();
      expect(result[0].isRegistered).toBe(false);
    });
  });

  describe('update', () => {
    it('should update an event successfully', async () => {
      const eventId = '550e8400-e29b-41d4-a716-446655440001';
      const updateEventDto: UpdateEventDto = {
        title: 'Updated Event Title',
        description: 'Updated description',
      };

      const updatedEvent = { ...mockEvent, ...updateEventDto };
      jest
        .spyOn(eventRepository, 'findOne')
        .mockResolvedValue(mockEvent as Event);
      jest
        .spyOn(eventRepository, 'save')
        .mockResolvedValue(updatedEvent as Event);

      const result = await service.update(eventId, updateEventDto);

      expect(eventRepository.findOne).toHaveBeenCalledWith({
        where: { id: eventId },
      });
      expect(eventRepository.save).toHaveBeenCalledWith(
        expect.objectContaining(updateEventDto),
      );
      expect(result.title).toBe(updateEventDto.title);
    });

    it('should update event dates', async () => {
      const eventId = '550e8400-e29b-41d4-a716-446655440001';
      const updateEventDto: UpdateEventDto = {
        startTime: '2024-12-20T10:00:00Z',
        endTime: '2024-12-20T11:00:00Z',
      };

      const updatedEvent = {
        ...mockEvent,
        startTime: new Date(updateEventDto.startTime!),
        endTime: new Date(updateEventDto.endTime!),
      };

      jest
        .spyOn(eventRepository, 'findOne')
        .mockResolvedValue(mockEvent as Event);
      jest
        .spyOn(eventRepository, 'save')
        .mockResolvedValue(updatedEvent as Event);

      await service.update(eventId, updateEventDto);

      expect(eventRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          startTime: new Date(updateEventDto.startTime!),
          endTime: new Date(updateEventDto.endTime!),
        }),
      );
    });

    it('should throw NotFoundException when event not found', async () => {
      const eventId = 'non-existent-id';
      const updateEventDto: UpdateEventDto = { title: 'Updated Title' };

      jest.spyOn(eventRepository, 'findOne').mockResolvedValue(null);

      await expect(service.update(eventId, updateEventDto)).rejects.toThrow(
        NotFoundException,
      );
      expect(eventRepository.save).not.toHaveBeenCalled();
    });
  });

  describe('remove', () => {
    it('should remove an event successfully', async () => {
      const eventId = '550e8400-e29b-41d4-a716-446655440001';
      jest
        .spyOn(eventRepository, 'findOne')
        .mockResolvedValue(mockEvent as Event);
      jest
        .spyOn(eventRepository, 'remove')
        .mockResolvedValue(mockEvent as Event);

      await service.remove(eventId);

      expect(eventRepository.findOne).toHaveBeenCalledWith({
        where: { id: eventId },
      });
      expect(eventRepository.remove).toHaveBeenCalledWith(mockEvent);
    });

    it('should handle removing non-existent event gracefully', async () => {
      const eventId = 'non-existent-id';
      jest.spyOn(eventRepository, 'findOne').mockResolvedValue(null);

      await service.remove(eventId);

      expect(eventRepository.findOne).toHaveBeenCalledWith({
        where: { id: eventId },
      });
      expect(eventRepository.remove).not.toHaveBeenCalled();
    });
  });
});
