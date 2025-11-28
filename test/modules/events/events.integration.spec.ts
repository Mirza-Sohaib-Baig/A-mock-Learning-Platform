import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { EventsModule } from '../../../src/modules/events/events.module';
import {
  Event,
  EventType,
  HostRole,
  EventStatus,
  EventVisibility,
} from '../../../src/modules/events/entities/event.entity';
import {
  EventRegistration,
  EventRegistrationStatus,
} from '../../../src/modules/events/entities/event-registration.entity';
import { User } from '../../../src/modules/users/entities/user.entity';
import { CreateEventDto } from '../../../src/modules/events/dto/create-event.dto';
import { UpdateEventDto } from '../../../src/modules/events/dto/update-event.dto';

describe('Events Integration Tests', () => {
  let app: INestApplication;
  let eventRepository: Repository<Event>;
  let registrationRepository: Repository<EventRegistration>;
  let userRepository: Repository<User>;

  const testUser: Partial<User> = {
    userId: 'a2d137c5-135d-4aaf-ac78-435ccb446054',
    firstName: 'Test',
    lastName: 'User',
    email: 'test.user@example.com',
    username: 'test_user',
  };

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: 'localhost',
          port: 5432,
          username: 'test',
          password: 'test',
          database: 'test_db',
          entities: [Event, EventRegistration, User],
          synchronize: true,
          logging: false,
        }),
        EventsModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();

    eventRepository = moduleFixture.get<Repository<Event>>(
      getRepositoryToken(Event),
    );
    registrationRepository = moduleFixture.get<Repository<EventRegistration>>(
      getRepositoryToken(EventRegistration),
    );
    userRepository = moduleFixture.get<Repository<User>>(
      getRepositoryToken(User),
    );
  });

  beforeEach(async () => {
    // Clean up database before each test
    await registrationRepository.clear();
    await eventRepository.clear();
    await userRepository.clear();

    // Create test user
    await userRepository.save(testUser as User);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('Event CRUD Operations', () => {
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

      const event = await eventRepository.save(createEventDto as any);

      expect(event.id).toBeDefined();
      expect(event.title).toBe(createEventDto.title);
      expect(event.description).toBe(createEventDto.description);
      expect(event.type).toBe(createEventDto.type);
      expect(event.hostName).toBe(createEventDto.hostName);
      expect(event.hostRole).toBe(createEventDto.hostRole);
      expect(event.currency).toBe('USD'); // Default value
      expect(event.registrationRequired).toBe(true); // Default value
    });

    it('should create an event with all optional fields', async () => {
      const createEventDto: CreateEventDto = {
        title: 'Group Coaching: Career Development',
        description: 'Interactive coaching session',
        type: EventType.GROUP_COACHING,
        hostId: testUser.userId,
        hostName: 'Jane Smith',
        hostRole: HostRole.COMPANY_ADMIN,
        meetingLink: 'https://meet.example.com/career',
        startTime: '2024-12-20T14:00:00Z',
        endTime: '2024-12-20T16:00:00Z',
        capacity: 25,
        priceCents: 5000,
        currency: 'USD',
        registrationRequired: true,
        visibility: EventVisibility.ORG,
        status: EventStatus.PUBLISHED,
      };

      const event = await eventRepository.save(createEventDto as any);

      expect(event.id).toBeDefined();
      expect(event.hostId).toBe(createEventDto.hostId);
      expect(event.meetingLink).toBe(createEventDto.meetingLink);
      expect(event.capacity).toBe(createEventDto.capacity);
      expect(event.priceCents).toBe(createEventDto.priceCents);
      expect(event.visibility).toBe(createEventDto.visibility);
    });

    it('should find an event by id', async () => {
      const event = await eventRepository.save({
        title: 'Test Event',
        type: EventType.WEBINAR,
        hostName: 'John Doe',
        hostRole: HostRole.INSTRUCTOR,
        startTime: new Date('2024-12-15T10:00:00Z'),
        endTime: new Date('2024-12-15T11:00:00Z'),
      } as any);

      const foundEvent = await eventRepository.findOne({
        where: { id: event.id },
      });

      expect(foundEvent).toBeDefined();
      expect(foundEvent!.id).toBe(event.id);
      expect(foundEvent!.title).toBe(event.title);
    });

    it('should update an event', async () => {
      const event = await eventRepository.save({
        title: 'Original Title',
        type: EventType.WEBINAR,
        hostName: 'John Doe',
        hostRole: HostRole.INSTRUCTOR,
        startTime: new Date('2024-12-15T10:00:00Z'),
        endTime: new Date('2024-12-15T11:00:00Z'),
      } as any);

      const updateEventDto: UpdateEventDto = {
        title: 'Updated Title',
        description: 'Updated description',
        status: EventStatus.COMPLETED,
      };

      await eventRepository.update(event.id, updateEventDto);

      const updatedEvent = await eventRepository.findOne({
        where: { id: event.id },
      });

      expect(updatedEvent!.title).toBe(updateEventDto.title);
      expect(updatedEvent!.description).toBe(updateEventDto.description);
      expect(updatedEvent!.status).toBe(updateEventDto.status);
    });

    it('should delete an event', async () => {
      const event = await eventRepository.save({
        title: 'Event to Delete',
        type: EventType.WEBINAR,
        hostName: 'John Doe',
        hostRole: HostRole.INSTRUCTOR,
        startTime: new Date('2024-12-15T10:00:00Z'),
        endTime: new Date('2024-12-15T11:00:00Z'),
      } as any);

      await eventRepository.remove(event);

      const deletedEvent = await eventRepository.findOne({
        where: { id: event.id },
      });

      expect(deletedEvent).toBeNull();
    });
  });

  describe('Event Registrations', () => {
    it('should create event registration', async () => {
      const event = await eventRepository.save({
        title: 'Test Event',
        type: EventType.WEBINAR,
        hostName: 'John Doe',
        hostRole: HostRole.INSTRUCTOR,
        startTime: new Date('2024-12-15T10:00:00Z'),
        endTime: new Date('2024-12-15T11:00:00Z'),
      } as any);

      const registration = await registrationRepository.save({
        eventId: event.id,
        userId: testUser.userId,
        status: EventRegistrationStatus.REGISTERED,
      });

      expect(registration.id).toBeDefined();
      expect(registration.eventId).toBe(event.id);
      expect(registration.userId).toBe(testUser.userId);
      expect(registration.status).toBe(EventRegistrationStatus.REGISTERED);
    });

    it('should update registration status to attended', async () => {
      const event = await eventRepository.save({
        title: 'Test Event',
        type: EventType.WEBINAR,
        hostName: 'John Doe',
        hostRole: HostRole.INSTRUCTOR,
        startTime: new Date('2024-12-15T10:00:00Z'),
        endTime: new Date('2024-12-15T11:00:00Z'),
      } as any);

      const registration = await registrationRepository.save({
        eventId: event.id,
        userId: testUser.userId,
        status: EventRegistrationStatus.REGISTERED,
      });

      (registration as any).status = EventRegistrationStatus.ATTENDED;
      registration.attendedAt = new Date();
      await registrationRepository.save(registration);

      const updatedRegistration = await registrationRepository.findOne({
        where: { id: registration.id },
      });

      expect(updatedRegistration!.status).toBe(
        EventRegistrationStatus.ATTENDED,
      );
      expect(updatedRegistration!.attendedAt).toBeDefined();
    });

    it('should cascade delete registrations when event is deleted', async () => {
      const event = await eventRepository.save({
        title: 'Test Event',
        type: EventType.WEBINAR,
        hostName: 'John Doe',
        hostRole: HostRole.INSTRUCTOR,
        startTime: new Date('2024-12-15T10:00:00Z'),
        endTime: new Date('2024-12-15T11:00:00Z'),
      } as any);

      const registration = await registrationRepository.save({
        eventId: event.id,
        userId: testUser.userId,
        status: EventRegistrationStatus.REGISTERED,
      });

      await eventRepository.remove(event);

      const deletedRegistration = await registrationRepository.findOne({
        where: { id: registration.id },
      });

      expect(deletedRegistration).toBeNull();
    });
  });

  describe('Event Filtering', () => {
    beforeEach(async () => {
      // Create multiple test events
      await eventRepository.save([
        {
          title: 'Webinar: TypeScript',
          type: EventType.WEBINAR,
          hostName: 'John Doe',
          hostRole: HostRole.INSTRUCTOR,
          startTime: new Date('2024-12-15T10:00:00Z'),
          endTime: new Date('2024-12-15T11:00:00Z'),
          status: EventStatus.PUBLISHED,
        },
        {
          title: 'Coaching: One-on-One',
          type: EventType.COACH,
          hostName: 'Jane Smith',
          hostRole: HostRole.INSTRUCTOR,
          startTime: new Date('2024-12-20T10:00:00Z'),
          endTime: new Date('2024-12-20T11:00:00Z'),
          status: EventStatus.PUBLISHED,
        },
        {
          title: 'Group Coaching: Career',
          type: EventType.GROUP_COACHING,
          hostName: 'Bob Johnson',
          hostRole: HostRole.COMPANY_ADMIN,
          startTime: new Date('2024-12-25T10:00:00Z'),
          endTime: new Date('2024-12-25T12:00:00Z'),
          status: EventStatus.COMPLETED,
        },
      ] as any);
    });

    it('should filter events by type', async () => {
      const queryBuilder = eventRepository.createQueryBuilder('e');
      queryBuilder.where('e.type = :type', { type: EventType.WEBINAR });

      const events = await queryBuilder.getMany();

      expect(events).toHaveLength(1);
      expect(events[0].type).toBe(EventType.WEBINAR);
    });

    it('should filter events by hostRole', async () => {
      const queryBuilder = eventRepository.createQueryBuilder('e');
      queryBuilder.where('e.host_role = :hostRole', {
        hostRole: HostRole.INSTRUCTOR,
      });

      const events = await queryBuilder.getMany();

      expect(events).toHaveLength(2);
      expect(events.every((e) => e.hostRole === HostRole.INSTRUCTOR)).toBe(
        true,
      );
    });

    it('should filter events by status', async () => {
      const queryBuilder = eventRepository.createQueryBuilder('e');
      queryBuilder.where('e.status = :status', {
        status: EventStatus.PUBLISHED,
      });

      const events = await queryBuilder.getMany();

      expect(events).toHaveLength(2);
      expect(events.every((e) => e.status === EventStatus.PUBLISHED)).toBe(
        true,
      );
    });

    it('should filter upcoming events', async () => {
      const now = new Date();
      const queryBuilder = eventRepository.createQueryBuilder('e');
      queryBuilder.where('e.start_time >= :now', { now });

      const events = await queryBuilder.getMany();

      expect(events.length).toBeGreaterThan(0);
      expect(events.every((e) => e.startTime >= now)).toBe(true);
    });
  });

  describe('Error Handling', () => {
    it('should handle non-existent event', async () => {
      const nonExistentId = '550e8400-e29b-41d4-a716-446655440999';

      const event = await eventRepository.findOne({
        where: { id: nonExistentId },
      });

      expect(event).toBeNull();
    });
  });
});
