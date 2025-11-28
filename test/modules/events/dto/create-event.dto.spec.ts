import { validate } from 'class-validator';
import { CreateEventDto } from '../../../../src/modules/events/dto/create-event.dto';
import {
  EventType,
  HostRole,
  EventStatus,
  EventVisibility,
} from '../../../../src/modules/events/entities/event.entity';

describe('CreateEventDto', () => {
  describe('validation', () => {
    it('should pass validation with valid data', async () => {
      const dto = new CreateEventDto();
      dto.title = 'Webinar: Introduction to TypeScript';
      dto.description = 'Learn the basics of TypeScript';
      dto.type = EventType.WEBINAR;
      dto.hostName = 'John Doe';
      dto.hostRole = HostRole.INSTRUCTOR;
      dto.startTime = '2024-12-15T10:00:00Z';
      dto.endTime = '2024-12-15T11:00:00Z';

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should pass validation with all optional fields', async () => {
      const dto = new CreateEventDto();
      dto.title = 'Webinar: Introduction to TypeScript';
      dto.description = 'Learn the basics of TypeScript';
      dto.type = EventType.WEBINAR;
      dto.hostId = 'a2d137c5-135d-4aaf-ac78-435ccb446054';
      dto.hostName = 'John Doe';
      dto.hostRole = HostRole.INSTRUCTOR;
      dto.meetingLink = 'https://meet.example.com/typescript';
      dto.startTime = '2024-12-15T10:00:00Z';
      dto.endTime = '2024-12-15T11:00:00Z';
      dto.capacity = 100;
      dto.priceCents = 2500;
      dto.currency = 'USD';
      dto.registrationRequired = true;
      dto.visibility = EventVisibility.PUBLIC;
      dto.status = EventStatus.PUBLISHED;

      const errors = await validate(dto);
      expect(errors).toHaveLength(0);
    });

    it('should fail validation when title is missing', async () => {
      const dto = new CreateEventDto();
      dto.type = EventType.WEBINAR;
      dto.hostName = 'John Doe';
      dto.hostRole = HostRole.INSTRUCTOR;
      dto.startTime = '2024-12-15T10:00:00Z';
      dto.endTime = '2024-12-15T11:00:00Z';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((e) => e.property === 'title')).toBe(true);
    });

    it('should fail validation when title is empty', async () => {
      const dto = new CreateEventDto();
      dto.title = '';
      dto.type = EventType.WEBINAR;
      dto.hostName = 'John Doe';
      dto.hostRole = HostRole.INSTRUCTOR;
      dto.startTime = '2024-12-15T10:00:00Z';
      dto.endTime = '2024-12-15T11:00:00Z';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((e) => e.property === 'title')).toBe(true);
    });

    it('should fail validation when title exceeds max length', async () => {
      const dto = new CreateEventDto();
      dto.title = 'a'.repeat(201); // Exceeds max length of 200
      dto.type = EventType.WEBINAR;
      dto.hostName = 'John Doe';
      dto.hostRole = HostRole.INSTRUCTOR;
      dto.startTime = '2024-12-15T10:00:00Z';
      dto.endTime = '2024-12-15T11:00:00Z';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((e) => e.property === 'title')).toBe(true);
    });

    it('should fail validation when type is missing', async () => {
      const dto = new CreateEventDto();
      dto.title = 'Test Event';
      dto.hostName = 'John Doe';
      dto.hostRole = HostRole.INSTRUCTOR;
      dto.startTime = '2024-12-15T10:00:00Z';
      dto.endTime = '2024-12-15T11:00:00Z';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((e) => e.property === 'type')).toBe(true);
    });

    it('should fail validation when type is invalid enum value', async () => {
      const dto = new CreateEventDto();
      dto.title = 'Test Event';
      dto.type = 'invalid_type' as any;
      dto.hostName = 'John Doe';
      dto.hostRole = HostRole.INSTRUCTOR;
      dto.startTime = '2024-12-15T10:00:00Z';
      dto.endTime = '2024-12-15T11:00:00Z';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((e) => e.property === 'type')).toBe(true);
    });

    it('should validate all EventType enum values', async () => {
      const validTypes = [
        EventType.COACH,
        EventType.WEBINAR,
        EventType.GROUP_COACHING,
      ];

      for (const type of validTypes) {
        const dto = new CreateEventDto();
        dto.title = 'Test Event';
        dto.type = type;
        dto.hostName = 'John Doe';
        dto.hostRole = HostRole.INSTRUCTOR;
        dto.startTime = '2024-12-15T10:00:00Z';
        dto.endTime = '2024-12-15T11:00:00Z';

        const errors = await validate(dto);
        const typeErrors = errors.filter((e) => e.property === 'type');
        expect(typeErrors).toHaveLength(0);
      }
    });

    it('should fail validation when hostName is missing', async () => {
      const dto = new CreateEventDto();
      dto.title = 'Test Event';
      dto.type = EventType.WEBINAR;
      dto.hostRole = HostRole.INSTRUCTOR;
      dto.startTime = '2024-12-15T10:00:00Z';
      dto.endTime = '2024-12-15T11:00:00Z';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((e) => e.property === 'hostName')).toBe(true);
    });

    it('should fail validation when hostRole is missing', async () => {
      const dto = new CreateEventDto();
      dto.title = 'Test Event';
      dto.type = EventType.WEBINAR;
      dto.hostName = 'John Doe';
      dto.startTime = '2024-12-15T10:00:00Z';
      dto.endTime = '2024-12-15T11:00:00Z';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((e) => e.property === 'hostRole')).toBe(true);
    });

    it('should validate all HostRole enum values', async () => {
      const validRoles = [
        HostRole.LEARNER,
        HostRole.INSTRUCTOR,
        HostRole.COMPANY_ADMIN,
      ];

      for (const role of validRoles) {
        const dto = new CreateEventDto();
        dto.title = 'Test Event';
        dto.type = EventType.WEBINAR;
        dto.hostName = 'John Doe';
        dto.hostRole = role;
        dto.startTime = '2024-12-15T10:00:00Z';
        dto.endTime = '2024-12-15T11:00:00Z';

        const errors = await validate(dto);
        const roleErrors = errors.filter((e) => e.property === 'hostRole');
        expect(roleErrors).toHaveLength(0);
      }
    });

    it('should fail validation when startTime is missing', async () => {
      const dto = new CreateEventDto();
      dto.title = 'Test Event';
      dto.type = EventType.WEBINAR;
      dto.hostName = 'John Doe';
      dto.hostRole = HostRole.INSTRUCTOR;
      dto.endTime = '2024-12-15T11:00:00Z';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((e) => e.property === 'startTime')).toBe(true);
    });

    it('should fail validation when startTime is not ISO8601', async () => {
      const dto = new CreateEventDto();
      dto.title = 'Test Event';
      dto.type = EventType.WEBINAR;
      dto.hostName = 'John Doe';
      dto.hostRole = HostRole.INSTRUCTOR;
      dto.startTime = 'invalid-date' as any;
      dto.endTime = '2024-12-15T11:00:00Z';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((e) => e.property === 'startTime')).toBe(true);
    });

    it('should fail validation when endTime is missing', async () => {
      const dto = new CreateEventDto();
      dto.title = 'Test Event';
      dto.type = EventType.WEBINAR;
      dto.hostName = 'John Doe';
      dto.hostRole = HostRole.INSTRUCTOR;
      dto.startTime = '2024-12-15T10:00:00Z';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((e) => e.property === 'endTime')).toBe(true);
    });

    it('should fail validation when hostId is not a valid UUID', async () => {
      const dto = new CreateEventDto();
      dto.title = 'Test Event';
      dto.type = EventType.WEBINAR;
      dto.hostId = 'invalid-uuid';
      dto.hostName = 'John Doe';
      dto.hostRole = HostRole.INSTRUCTOR;
      dto.startTime = '2024-12-15T10:00:00Z';
      dto.endTime = '2024-12-15T11:00:00Z';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((e) => e.property === 'hostId')).toBe(true);
    });

    it('should pass validation when hostId is a valid UUID', async () => {
      const dto = new CreateEventDto();
      dto.title = 'Test Event';
      dto.type = EventType.WEBINAR;
      dto.hostId = 'a2d137c5-135d-4aaf-ac78-435ccb446054';
      dto.hostName = 'John Doe';
      dto.hostRole = HostRole.INSTRUCTOR;
      dto.startTime = '2024-12-15T10:00:00Z';
      dto.endTime = '2024-12-15T11:00:00Z';

      const errors = await validate(dto);
      const hostIdErrors = errors.filter((e) => e.property === 'hostId');
      expect(hostIdErrors).toHaveLength(0);
    });

    it('should fail validation when capacity is negative', async () => {
      const dto = new CreateEventDto();
      dto.title = 'Test Event';
      dto.type = EventType.WEBINAR;
      dto.hostName = 'John Doe';
      dto.hostRole = HostRole.INSTRUCTOR;
      dto.startTime = '2024-12-15T10:00:00Z';
      dto.endTime = '2024-12-15T11:00:00Z';
      dto.capacity = -1;

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((e) => e.property === 'capacity')).toBe(true);
    });

    it('should fail validation when capacity is zero', async () => {
      const dto = new CreateEventDto();
      dto.title = 'Test Event';
      dto.type = EventType.WEBINAR;
      dto.hostName = 'John Doe';
      dto.hostRole = HostRole.INSTRUCTOR;
      dto.startTime = '2024-12-15T10:00:00Z';
      dto.endTime = '2024-12-15T11:00:00Z';
      dto.capacity = 0;

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((e) => e.property === 'capacity')).toBe(true);
    });

    it('should validate all EventVisibility enum values', async () => {
      const validVisibilities = [
        EventVisibility.PUBLIC,
        EventVisibility.ORG,
        EventVisibility.PRIVATE,
      ];

      for (const visibility of validVisibilities) {
        const dto = new CreateEventDto();
        dto.title = 'Test Event';
        dto.type = EventType.WEBINAR;
        dto.hostName = 'John Doe';
        dto.hostRole = HostRole.INSTRUCTOR;
        dto.startTime = '2024-12-15T10:00:00Z';
        dto.endTime = '2024-12-15T11:00:00Z';
        dto.visibility = visibility;

        const errors = await validate(dto);
        const visibilityErrors = errors.filter(
          (e) => e.property === 'visibility',
        );
        expect(visibilityErrors).toHaveLength(0);
      }
    });

    it('should validate all EventStatus enum values', async () => {
      const validStatuses = [
        EventStatus.PUBLISHED,
        EventStatus.COMPLETED,
        EventStatus.CANCELLED,
      ];

      for (const status of validStatuses) {
        const dto = new CreateEventDto();
        dto.title = 'Test Event';
        dto.type = EventType.WEBINAR;
        dto.hostName = 'John Doe';
        dto.hostRole = HostRole.INSTRUCTOR;
        dto.startTime = '2024-12-15T10:00:00Z';
        dto.endTime = '2024-12-15T11:00:00Z';
        dto.status = status;

        const errors = await validate(dto);
        const statusErrors = errors.filter((e) => e.property === 'status');
        expect(statusErrors).toHaveLength(0);
      }
    });

    it('should fail validation when currency is not 3 characters', async () => {
      const dto = new CreateEventDto();
      dto.title = 'Test Event';
      dto.type = EventType.WEBINAR;
      dto.hostName = 'John Doe';
      dto.hostRole = HostRole.INSTRUCTOR;
      dto.startTime = '2024-12-15T10:00:00Z';
      dto.endTime = '2024-12-15T11:00:00Z';
      dto.currency = 'US';

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((e) => e.property === 'currency')).toBe(true);
    });

    it('should fail validation when meetingLink exceeds max length', async () => {
      const dto = new CreateEventDto();
      dto.title = 'Test Event';
      dto.type = EventType.WEBINAR;
      dto.hostName = 'John Doe';
      dto.hostRole = HostRole.INSTRUCTOR;
      dto.startTime = '2024-12-15T10:00:00Z';
      dto.endTime = '2024-12-15T11:00:00Z';
      dto.meetingLink = 'a'.repeat(256); // Exceeds max length of 255

      const errors = await validate(dto);
      expect(errors.length).toBeGreaterThan(0);
      expect(errors.some((e) => e.property === 'meetingLink')).toBe(true);
    });
  });
});
