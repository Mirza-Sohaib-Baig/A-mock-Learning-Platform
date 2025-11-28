import { Test, TestingModule } from '@nestjs/testing';
import { EventsController } from '../../../src/modules/events/controllers/events.controller';
import { EventsService } from '../../../src/modules/events/services/events.service';
import { CreateEventDto } from '../../../src/modules/events/dto/create-event.dto';
import { UpdateEventDto } from '../../../src/modules/events/dto/update-event.dto';
import { EventResponseDto } from '../../../src/modules/events/dto/event-response.dto';
import {
  EventType,
  HostRole,
  EventStatus,
  EventVisibility,
  EventFormat,
} from '../../../src/modules/events/entities/event.entity';
import { NotFoundException } from '@nestjs/common';

describe('EventsController', () => {
  let controller: EventsController;
  let service: EventsService;

  const mockEventsService = {
    create: jest.fn(),
    findAll: jest.fn(),
    findOne: jest.fn(),
    update: jest.fn(),
    remove: jest.fn(),
    list: jest.fn(),
    register: jest.fn(),
  };

  const mockEvent: EventResponseDto = {
    id: '550e8400-e29b-41d4-a716-446655440001',
    title: 'Webinar: Introduction to TypeScript',
    description: 'Learn the basics of TypeScript',
    type: EventType.WEBINAR,
    hostId: 'a2d137c5-135d-4aaf-ac78-435ccb446054',
    hostName: 'John Doe',
    hostRole: HostRole.INSTRUCTOR,
    meetingLink: 'https://meet.example.com/typescript',
    meetingId: null,
    meetingPasscode: null,
    meetingPlatform: null,
    imageUrl: null,
    stripePriceId: 'price_1SQssLLv5NejGO8GwjMIrVyv',
    startTime: '2024-12-15T10:00:00Z',
    endTime: '2024-12-15T11:00:00Z',
    capacity: 100,
    seatsRemaining: 100,
    isFull: false,
    priceCents: 2500,
    currency: 'USD',
    registrationRequired: true,
    visibility: EventVisibility.PUBLIC,
    status: EventStatus.PUBLISHED,
    format: EventFormat.ONLINE,
    registrationStatus: null,
    isRegistered: false,
    createdAt: '2024-12-01T10:00:00Z',
    updatedAt: '2024-12-01T10:00:00Z',
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [EventsController],
      providers: [
        {
          provide: EventsService,
          useValue: mockEventsService,
        },
      ],
    }).compile();

    controller = module.get<EventsController>(EventsController);
    service = module.get<EventsService>(EventsService);
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  describe('create', () => {
    it('should create an event', async () => {
      const createEventDto: CreateEventDto = {
        title: 'Webinar: Introduction to TypeScript',
        description: 'Learn the basics of TypeScript',
        type: EventType.WEBINAR,
        hostName: 'John Doe',
        hostRole: HostRole.INSTRUCTOR,
        startTime: '2024-12-15T10:00:00Z',
        endTime: '2024-12-15T11:00:00Z',
      };

      const mockReq = { user: { userId: 'user-123' } } as any;
      jest.spyOn(service, 'create').mockResolvedValue(mockEvent);

      const result = await controller.create(createEventDto, mockReq);

      expect(service.create).toHaveBeenCalledWith(createEventDto, 'user-123');
      expect(result).toEqual(mockEvent);
    });
  });

  describe('findOne', () => {
    it('should return an event by id including user context', async () => {
      const eventId = '550e8400-e29b-41d4-a716-446655440001';
      jest.spyOn(service, 'findOne').mockResolvedValue(mockEvent);

      const result = await controller.findOne(eventId, {
        user: { userId: 'user-123' },
      });

      expect(service.findOne).toHaveBeenCalledWith(eventId, 'user-123');
      expect(result).toEqual(mockEvent);
    });

    it('should throw NotFoundException when event not found', async () => {
      const eventId = 'non-existent-id';
      jest
        .spyOn(service, 'findOne')
        .mockRejectedValue(new NotFoundException('Event not found'));

      await expect(controller.findOne(eventId)).rejects.toThrow(
        NotFoundException,
      );
      expect(service.findOne).toHaveBeenCalledWith(eventId, undefined);
    });
  });

  describe('list', () => {
    it('should return all events when no filters provided', async () => {
      const events = [mockEvent, { ...mockEvent, id: '2' }];
      jest.spyOn(service, 'list').mockResolvedValue(events);

      const result = await controller.list();

      expect(service.list).toHaveBeenCalledWith({
        type: undefined,
        hostRole: undefined,
        status: undefined,
        q: undefined,
        limit: undefined,
        offset: undefined,
        userId: undefined,
        upcoming: false,
      });
      expect(result).toEqual(events);
    });

    it('should filter events by type', async () => {
      const events = [mockEvent];
      jest.spyOn(service, 'list').mockResolvedValue(events);

      const result = await controller.list(EventType.WEBINAR);

      expect(service.list).toHaveBeenCalledWith({
        type: EventType.WEBINAR,
        hostRole: undefined,
        status: undefined,
        q: undefined,
        limit: undefined,
        offset: undefined,
        userId: undefined,
        upcoming: false,
      });
      expect(result).toEqual(events);
    });

    it('should filter events by hostRole', async () => {
      const events = [mockEvent];
      jest.spyOn(service, 'list').mockResolvedValue(events);

      const result = await controller.list(undefined, HostRole.INSTRUCTOR);

      expect(service.list).toHaveBeenCalledWith({
        type: undefined,
        hostRole: HostRole.INSTRUCTOR,
        status: undefined,
        q: undefined,
        limit: undefined,
        offset: undefined,
        userId: undefined,
        upcoming: false,
      });
      expect(result).toEqual(events);
    });

    it('should filter events by status', async () => {
      const events = [mockEvent];
      jest.spyOn(service, 'list').mockResolvedValue(events);

      const result = await controller.list(
        undefined,
        undefined,
        EventStatus.PUBLISHED,
      );

      expect(service.list).toHaveBeenCalledWith({
        type: undefined,
        hostRole: undefined,
        status: EventStatus.PUBLISHED,
        q: undefined,
        limit: undefined,
        offset: undefined,
        userId: undefined,
        upcoming: false,
      });
      expect(result).toEqual(events);
    });

    it('should filter events by search query', async () => {
      const events = [mockEvent];
      jest.spyOn(service, 'list').mockResolvedValue(events);

      const result = await controller.list(
        undefined,
        undefined,
        undefined,
        'TypeScript',
      );

      expect(service.list).toHaveBeenCalledWith({
        type: undefined,
        hostRole: undefined,
        status: undefined,
        q: 'TypeScript',
        limit: undefined,
        offset: undefined,
        userId: undefined,
        upcoming: false,
      });
      expect(result).toEqual(events);
    });

    it('should apply pagination', async () => {
      const events = [mockEvent];
      jest.spyOn(service, 'list').mockResolvedValue(events);

      const result = await controller.list(
        undefined,
        undefined,
        undefined,
        undefined,
        10,
        20,
      );

      expect(service.list).toHaveBeenCalledWith({
        type: undefined,
        hostRole: undefined,
        status: undefined,
        q: undefined,
        limit: 10,
        offset: 20,
        userId: undefined,
        upcoming: false,
      });
      expect(result).toEqual(events);
    });

    it('should filter upcoming events', async () => {
      const events = [mockEvent];
      jest.spyOn(service, 'list').mockResolvedValue(events);

      const result = await controller.list(
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        'true',
      );

      expect(service.list).toHaveBeenCalledWith({
        type: undefined,
        hostRole: undefined,
        status: undefined,
        q: undefined,
        limit: undefined,
        offset: undefined,
        userId: undefined,
        upcoming: true,
      });
      expect(result).toEqual(events);
    });

    it('should include userId from authenticated request', async () => {
      const events = [mockEvent];
      const mockRequest = {
        user: { userId: 'user-123' },
      };

      jest.spyOn(service, 'list').mockResolvedValue(events);

      const result = await controller.list(
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        mockRequest,
      );

      expect(service.list).toHaveBeenCalledWith({
        type: undefined,
        hostRole: undefined,
        status: undefined,
        q: undefined,
        limit: undefined,
        offset: undefined,
        userId: 'user-123',
        upcoming: false,
      });
      expect(result).toEqual(events);
    });

    it('should handle request without user', async () => {
      const events = [mockEvent];
      jest.spyOn(service, 'list').mockResolvedValue(events);

      const result = await controller.list(
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        undefined,
        {},
      );

      expect(service.list).toHaveBeenCalledWith({
        type: undefined,
        hostRole: undefined,
        status: undefined,
        q: undefined,
        limit: undefined,
        offset: undefined,
        userId: undefined,
        upcoming: false,
      });
      expect(result).toEqual(events);
    });
  });

  describe('register', () => {
    it('should register the authenticated user for an event', async () => {
      const eventId = mockEvent.id;
      const userId = 'user-123';
      jest.spyOn(service, 'register').mockResolvedValue(mockEvent);

      const result = await controller.register(eventId, { user: { userId } });

      expect(service.register).toHaveBeenCalledWith(eventId, userId);
      expect(result).toEqual(mockEvent);
    });

    it('should throw UnauthorizedException when user is missing', async () => {
      expect(() => controller.register(mockEvent.id, {} as any)).toThrow(
        'Authentication required',
      );
      expect(service.register).not.toHaveBeenCalled();
    });
  });

  describe('update', () => {
    it('should update an event', async () => {
      const eventId = '550e8400-e29b-41d4-a716-446655440001';
      const updateEventDto: UpdateEventDto = {
        title: 'Updated Event Title',
        description: 'Updated description',
      };

      const updatedEvent = { ...mockEvent, ...updateEventDto };
      jest.spyOn(service, 'update').mockResolvedValue(updatedEvent);

      const result = await controller.update(eventId, updateEventDto);

      expect(service.update).toHaveBeenCalledWith(eventId, updateEventDto);
      expect(result).toEqual(updatedEvent);
    });

    it('should throw NotFoundException when event not found', async () => {
      const eventId = 'non-existent-id';
      const updateEventDto: UpdateEventDto = { title: 'Updated Title' };

      jest
        .spyOn(service, 'update')
        .mockRejectedValue(new NotFoundException('Event not found'));

      await expect(controller.update(eventId, updateEventDto)).rejects.toThrow(
        NotFoundException,
      );
      expect(service.update).toHaveBeenCalledWith(eventId, updateEventDto);
    });
  });

  describe('remove', () => {
    it('should remove an event', async () => {
      const eventId = '550e8400-e29b-41d4-a716-446655440001';
      jest.spyOn(service, 'remove').mockResolvedValue(undefined);

      const result = await controller.remove(eventId);

      expect(service.remove).toHaveBeenCalledWith(eventId);
      expect(result).toBeUndefined();
    });
  });
});
