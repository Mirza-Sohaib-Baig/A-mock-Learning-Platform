import {
  Injectable,
  NotFoundException,
  Logger,
  OnModuleInit,
  OnModuleDestroy,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, In } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import {
  Event,
  EventFormat,
  MeetingPlatform,
  EventStatus,
  EventVisibility,
  EventAccessType,
} from '../entities/event.entity';
import {
  EventRegistration,
  EventRegistrationStatus,
} from '../entities/event-registration.entity';
import { CreateEventDto } from '../dto/create-event.dto';
import { UpdateEventDto } from '../dto/update-event.dto';
import {
  EventResponseDto,
  EventParticipantDto,
} from '../dto/event-response.dto';
import { ZoomService } from '../../meetings/services/zoom.service';
import { MicrosoftTeamsService } from '../../meetings/services/microsoft-teams.service';
import { SpacesService } from '../../courses/services/spaces.service';
import { UserOrganization } from '../../organizations/entities/user-organization.entity';

@Injectable()
export class EventsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EventsService.name);
  private statusUpdateInterval: NodeJS.Timeout | null = null;

  constructor(
    @InjectRepository(Event)
    private readonly repo: Repository<Event>,
    @InjectRepository(EventRegistration)
    private readonly regRepo: Repository<EventRegistration>,
    @InjectRepository(UserOrganization)
    private readonly userOrgRepo: Repository<UserOrganization>,
    private readonly zoomService: ZoomService,
    private readonly microsoftTeamsService: MicrosoftTeamsService,
    private readonly spacesService: SpacesService,
    private readonly configService: ConfigService,
  ) {}

  onModuleInit() {
    // Run status update immediately on startup
    void this.updateEventStatuses();

    // Schedule status updates every 5 minutes
    this.statusUpdateInterval = setInterval(
      () => {
        void this.updateEventStatuses();
      },
      5 * 60 * 1000, // 5 minutes in milliseconds
    );

    this.logger.log('Event status update scheduler initialized');
  }

  onModuleDestroy() {
    if (this.statusUpdateInterval) {
      clearInterval(this.statusUpdateInterval);
      this.logger.log('Event status update scheduler stopped');
    }
  }

  /**
   * Updates event statuses based on their end time
   * - Events with endTime in the past and status 'scheduled' or 'published' → 'completed'
   * - Events with startTime in the future and status 'completed' → 'scheduled' (edge case)
   */
  async updateEventStatuses(): Promise<void> {
    try {
      const now = new Date();

      // Update events that have ended (endTime <= now) and are still scheduled/published
      const result = await this.repo
        .createQueryBuilder()
        .update(Event)
        .set({ status: EventStatus.COMPLETED })
        .where('end_time <= :now', { now })
        .andWhere('status IN (:...statuses)', {
          statuses: [EventStatus.SCHEDULED, EventStatus.PUBLISHED],
        })
        .execute();

      if (result.affected && result.affected > 0) {
        this.logger.log(
          `Updated ${result.affected} event(s) to 'completed' status`,
        );
      }
    } catch (error) {
      this.logger.error('Error updating event statuses:', error);
    }
  }

  async create(
    dto: CreateEventDto,
    userId?: string,
    imageFile?: Express.Multer.File,
    organizationId?: string,
    isSuperadmin?: boolean,
  ): Promise<EventResponseDto> {
    let meetingLink: string | null = dto.meetingLink || null;
    let meetingId: string | null = null;
    let meetingPasscode: string | null = null;
    let imageUrl: string | null = dto.imageUrl || null;

    // Handle image file upload to S3
    if (imageFile) {
      this.logger.log(
        `Processing image upload: ${imageFile.originalname}, size: ${imageFile.size}, mimetype: ${imageFile.mimetype}`,
      );
      try {
        const bucketName =
          this.configService.get<string>('AZURE_STORAGE_EVENTS_CONTAINER') ||
          this.configService.get<string>('EVENTS_BUCKET_NAME') ||
          this.configService.get<string>('SPACES_BUCKET_NAME');

        this.logger.log(`Bucket name: ${bucketName || 'NOT CONFIGURED'}`);

        if (!bucketName) {
          this.logger.error(
            'No bucket name configured for event images. Please set AZURE_STORAGE_EVENTS_CONTAINER, EVENTS_BUCKET_NAME, or SPACES_BUCKET_NAME environment variable.',
          );
          throw new BadRequestException(
            'Image upload failed: No bucket name configured. Please set AZURE_STORAGE_EVENTS_CONTAINER, EVENTS_BUCKET_NAME, or SPACES_BUCKET_NAME environment variable.',
          );
        }

        if (!imageFile.buffer) {
          this.logger.error('Image file buffer is missing');
          throw new BadRequestException('Image file buffer is missing');
        }

        // Ensure container exists before uploading with public access for event banners
        await this.spacesService.ensureContainerExists(bucketName, true);

        // Generate unique file path
        const fileExtension = imageFile.originalname.split('.').pop() || 'jpg';
        const fileName = `events/${uuidv4()}.${fileExtension}`;

        this.logger.log(`Uploading image to S3: ${bucketName}/${fileName}`);

        // Upload to S3
        const uploadResult = await this.spacesService.uploadFileFromBuffer(
          bucketName,
          fileName,
          imageFile.buffer,
          imageFile.mimetype,
          true, // Make public
        );

        imageUrl = uploadResult.url;
        this.logger.log(
          `Event banner image uploaded successfully to: ${imageUrl}`,
        );
      } catch (error) {
        this.logger.error(
          `Failed to upload event banner image: ${error.message}`,
          error instanceof Error ? error.stack : undefined,
        );
        // If imageUrl was provided in DTO, use it; otherwise fail
        if (!dto.imageUrl) {
          throw new BadRequestException(
            `Failed to upload event banner image: ${error.message}`,
          );
        }
        // If imageUrl was provided, continue with that instead
        imageUrl = dto.imageUrl;
        this.logger.warn(
          `Image upload failed, using provided imageUrl: ${dto.imageUrl}`,
        );
      }
    } else {
      this.logger.log('No image file provided in request');
    }

    // Create meeting on specified platform if platform is provided and format is online
    if (
      dto.meetingPlatform &&
      dto.format === EventFormat.ONLINE &&
      !dto.meetingLink
    ) {
      try {
        const meetingOptions = {
          title: dto.title,
          description: dto.description,
          startTime: new Date(dto.startTime),
          endTime: new Date(dto.endTime),
        };

        let meetingDetails;
        if (dto.meetingPlatform === MeetingPlatform.ZOOM) {
          if (!this.zoomService.isConfigured()) {
            this.logger.warn(
              'Zoom service is not configured. Event will be created without meeting link.',
            );
          } else {
            meetingDetails =
              await this.zoomService.createMeeting(meetingOptions);
          }
        } else if (dto.meetingPlatform === MeetingPlatform.MICROSOFT_TEAMS) {
          if (!this.microsoftTeamsService.isConfigured()) {
            this.logger.warn(
              'Microsoft Teams service is not configured. Please set MICROSOFT_TENANT_ID, MICROSOFT_CLIENT_ID, MICROSOFT_CLIENT_SECRET, and MICROSOFT_ORGANIZER_EMAIL environment variables. Event will be created without meeting link.',
            );
          } else {
            meetingDetails =
              await this.microsoftTeamsService.createMeeting(meetingOptions);
          }
        }

        if (meetingDetails) {
          meetingLink = meetingDetails.meetingLink;
          meetingId = meetingDetails.meetingId;
          meetingPasscode = meetingDetails.passcode || null;
        }
      } catch (error) {
        // Log error but don't fail event creation if meeting creation fails
        this.logger.error(
          `Failed to create ${dto.meetingPlatform} meeting for event "${dto.title}":`,
          error instanceof Error ? error.message : String(error),
          error instanceof Error ? error.stack : undefined,
        );
        this.logger.warn(
          `Event will be created without meeting link. Error details: ${error instanceof Error ? error.message : JSON.stringify(error)}`,
        );
      }
    }

    // Always set status to SCHEDULED for new events
    // Ignore any 'published' status from the request - new events should be 'scheduled'
    // Only allow explicit status if it's NOT 'published' (e.g., 'cancelled', 'completed')
    const { status: _, ...dtoWithoutStatus } = dto;
    let eventStatus = EventStatus.SCHEDULED; // Default to SCHEDULED
    if (dto.status && dto.status !== EventStatus.PUBLISHED) {
      // Allow other statuses like 'cancelled', 'completed', 'scheduled' if explicitly set
      eventStatus = dto.status;
    }

    this.logger.log(`Creating event with imageUrl: ${imageUrl || 'null'}`);

    // Use organizationId passed from controller
    // For superadmins: comes from DTO (user selected from dropdown)
    // For regular users: extracted from their userOrganizations
    const finalOrganizationId: string | null = organizationId || null;

    // Organization ID is required for all events
    if (!finalOrganizationId) {
      throw new BadRequestException(
        'Organization ID is required. User must belong to an organization or select one (for superadmins).',
      );
    }

    // If event is private, organizationId must be provided
    if (dto.visibility === EventVisibility.PRIVATE && !finalOrganizationId) {
      throw new BadRequestException(
        'Organization ID is required for private events.',
      );
    }

    this.logger.log(`Setting organizationId for event: ${finalOrganizationId}`);

    const entity = this.repo.create({
      ...dtoWithoutStatus,
      startTime: new Date(dto.startTime),
      endTime: new Date(dto.endTime),
      currency: dto.currency ?? 'USD',
      registrationRequired: dto.registrationRequired ?? true,
      format: dto.format ?? EventFormat.ONLINE,
      status: eventStatus, // ALWAYS explicitly set - defaults to SCHEDULED
      imageUrl, // Use the uploaded image URL or the provided one
      meetingLink,
      meetingId,
      meetingPasscode,
      meetingPlatform:
        dto.meetingPlatform ||
        (dto.meetingLink ? MeetingPlatform.CUSTOM : null),
      stripePriceId: dto.stripePriceId ?? null,
      organizationId: finalOrganizationId, // Set organizationId from authenticated user
      visibility: dto.visibility ?? EventVisibility.PUBLIC, // Default to public if not specified
      accessType: dto.accessType ?? EventAccessType.FREE, // Default to free if not specified
    });
    const saved = await this.repo.save(entity);
    this.logger.log(
      `Event created with ID: ${saved.id}, imageUrl: ${saved.imageUrl || 'null'}`,
    );
    return this.map(saved, 0); // New events have no registrations
  }

  async register(
    eventId: string,
    userId: string,
    userOrganizationIds?: string[],
    isSuperadmin?: boolean,
  ): Promise<EventResponseDto> {
    const event = await this.repo.findOne({ where: { id: eventId } });
    if (!event) {
      throw new NotFoundException('Event not found');
    }

    // Check if user can access this private event (unless superadmin)
    if (event.visibility === EventVisibility.PRIVATE && !isSuperadmin) {
      if (!userOrganizationIds || userOrganizationIds.length === 0) {
        throw new NotFoundException('Event not found');
      }

      if (!event.organizationId) {
        throw new NotFoundException('Event not found');
      }

      if (!userOrganizationIds.includes(event.organizationId)) {
        throw new NotFoundException('Event not found');
      }
    }

    if (event.status === EventStatus.CANCELLED) {
      throw new BadRequestException('Cannot register for a cancelled event');
    }

    if (event.endTime < new Date()) {
      throw new BadRequestException(
        'Cannot register for an event that has already ended',
      );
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

    // Check if user can access this event before allowing registration
    // This ensures users can't register for private events from other organizations
    return this.findOne(eventId, userId, userOrganizationIds, isSuperadmin);
  }

  async findOne(
    id: string,
    userId?: string,
    userOrganizationIds?: string[],
    isSuperadmin?: boolean,
  ): Promise<EventResponseDto> {
    // Check and update status before fetching
    await this.updateEventStatusIfNeeded(id);

    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) throw new NotFoundException('Event not found');

    // If event is private, check if user belongs to the same organization
    // Superadmins can view all events regardless of organization
    if (entity.visibility === EventVisibility.PRIVATE && !isSuperadmin) {
      if (!userOrganizationIds || userOrganizationIds.length === 0) {
        throw new NotFoundException('Event not found'); // Don't reveal private events exist
      }

      if (!entity.organizationId) {
        // Private event without organization - should not happen, but handle gracefully
        throw new NotFoundException('Event not found');
      }

      if (!userOrganizationIds.includes(entity.organizationId)) {
        throw new NotFoundException('Event not found'); // Don't reveal private events exist
      }
    }

    // Count registered users
    const registeredCount = await this.regRepo.count({
      where: {
        eventId: id,
        status: EventRegistrationStatus.REGISTERED,
      },
    });

    // Fetch all registered participants with user details
    const registrations = await this.regRepo.find({
      where: {
        eventId: id,
        status: EventRegistrationStatus.REGISTERED,
      },
      relations: ['user'],
      order: {
        registeredAt: 'ASC',
      },
    });

    // Map registrations to participant DTOs (filter out any with missing user data)
    const participants: EventParticipantDto[] = registrations
      .filter((reg) => reg.user) // Safety check: ensure user exists
      .map((reg) => ({
        userId: reg.user.userId,
        username: reg.user.username,
        email: reg.user.email,
        firstName: reg.user.firstName ?? null,
        lastName: reg.user.lastName ?? null,
        imageUrl: reg.user.imageUrl ?? null,
        registeredAt: reg.registeredAt.toISOString(),
      }));

    const dto = this.map(entity, registeredCount, participants);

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

  async list(params: {
    type?: string;
    hostRole?: string;
    status?: string;
    q?: string;
    limit?: number;
    offset?: number;
    userId?: string;
    upcoming?: boolean;
    accessType?: string;
    userOrganizationIds?: string[];
    isSuperadmin?: boolean;
    orderByCreationDate?: boolean;
  }): Promise<EventResponseDto[]> {
    // Update statuses for events that have passed (runs in background, doesn't block)
    this.updateEventStatuses().catch((err) => {
      this.logger.error('Background status update failed:', err);
    });

    // Order by creation date for admin/superadmin/instructor, by start time for learners
    const qb = this.repo.createQueryBuilder('e');
    if (params.orderByCreationDate) {
      qb.orderBy('e.created_at', 'DESC');
    } else {
      qb.orderBy('e.start_time', 'ASC');
    }

    // Filter events by visibility and organization
    // - Public events: visible to everyone
    // - Private events: only visible to users in the same organization
    // - Superadmins: can see all events regardless of organization
    if (params.isSuperadmin) {
      // Superadmins can see all events (public, private, org) - no filtering needed
      this.logger.debug('Superadmin viewing events - showing all events');
    } else if (
      params.userOrganizationIds &&
      params.userOrganizationIds.length > 0
    ) {
      // Users with organizations: show public events OR private events from their organizations
      qb.andWhere(
        '(e.visibility = :publicVisibility OR (e.visibility = :privateVisibility AND e.organization_id IN (:...orgIds)))',
        {
          publicVisibility: EventVisibility.PUBLIC,
          privateVisibility: EventVisibility.PRIVATE,
          orgIds: params.userOrganizationIds,
        },
      );
    } else {
      // If user has no organizations, only show public events
      qb.andWhere('e.visibility = :publicVisibility', {
        publicVisibility: EventVisibility.PUBLIC,
      });
    }

    // Filter by event type (coach, webinar, group_coaching)
    if (params.type) {
      qb.andWhere('e.type = :type', { type: params.type });
    }

    // Filter by host role (instructor, company_admin) - skip 'learner' as it's not a valid filter
    if (params.hostRole && params.hostRole !== 'learner') {
      qb.andWhere('e.host_role = :hostRole', { hostRole: params.hostRole });
    }

    // Filter by status (scheduled, completed, cancelled, published)
    if (params.status) {
      qb.andWhere('e.status = :status', { status: params.status });
    }

    // Filter by access type (free, paid)
    if (params.accessType) {
      qb.andWhere('e.access_type = :accessType', {
        accessType: params.accessType,
      });
    }

    // Search query - searches in title and description
    if (params.q) {
      qb.andWhere(
        `LOWER(e.title || ' ' || COALESCE(e.description, '')) LIKE :q`,
        { q: `%${params.q.toLowerCase()}%` },
      );
    }
    if (params.upcoming === true) {
      qb.andWhere('e.start_time >= NOW()');
      // When filtering for upcoming events, also filter by scheduled status unless status is explicitly provided
      if (!params.status) {
        qb.andWhere('e.status = :scheduledStatus', {
          scheduledStatus: EventStatus.SCHEDULED,
        });
      }
    }

    qb.take(params.limit ?? 20).skip(params.offset ?? 0);

    const events = await qb.getMany();

    // Count registrations for all events (for seat tracking)
    let countMap = new Map<string, number>();
    if (events.length > 0) {
      const eventIds = events.map((e) => e.id);

      // Count registered users per event (excluding cancelled/waitlisted)
      const registrationCounts = await this.regRepo
        .createQueryBuilder('er')
        .select('er.eventId', 'eventId')
        .addSelect('COUNT(*)', 'count')
        .where('er.eventId IN (:...eventIds)', { eventIds })
        .andWhere('er.status = :status', {
          status: EventRegistrationStatus.REGISTERED,
        })
        .groupBy('er.eventId')
        .getRawMany();

      countMap = new Map(
        registrationCounts.map((r) => [r.eventId, parseInt(r.count, 10)]),
      );
    }

    // If authenticated, load user's registrations separately and merge
    if (params.userId && events.length > 0) {
      const eventIds = events.map((e) => e.id);
      const registrations = await this.regRepo.find({
        where: { eventId: In(eventIds), userId: params.userId },
      });

      const regMap = new Map(registrations.map((r) => [r.eventId, r]));

      return events.map((event) => {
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
    return events.map((event) => {
      const registeredCount = countMap.get(event.id) || 0;
      return this.map(event, registeredCount);
    });
  }

  async update(
    id: string,
    dto: UpdateEventDto,
    imageFile?: Express.Multer.File,
  ): Promise<EventResponseDto> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) throw new NotFoundException('Event not found');

    let imageUrl: string | null = dto.imageUrl ?? entity.imageUrl ?? null;
    const oldImageUrl = entity.imageUrl;

    // Handle image file upload to S3 if a new image is provided
    if (imageFile) {
      this.logger.log(
        `Processing image upload for event update: ${imageFile.originalname}, size: ${imageFile.size}, mimetype: ${imageFile.mimetype}`,
      );
      try {
        const bucketName =
          this.configService.get<string>('AZURE_STORAGE_EVENTS_CONTAINER') ||
          this.configService.get<string>('EVENTS_BUCKET_NAME') ||
          this.configService.get<string>('SPACES_BUCKET_NAME');

        this.logger.log(`Bucket name: ${bucketName || 'NOT CONFIGURED'}`);

        if (!bucketName) {
          this.logger.error(
            'No bucket name configured for event images. Please set AZURE_STORAGE_EVENTS_CONTAINER, EVENTS_BUCKET_NAME, or SPACES_BUCKET_NAME environment variable.',
          );
          throw new BadRequestException(
            'Image upload failed: No bucket name configured. Please set AZURE_STORAGE_EVENTS_CONTAINER, EVENTS_BUCKET_NAME, or SPACES_BUCKET_NAME environment variable.',
          );
        }

        if (!imageFile.buffer) {
          this.logger.error('Image file buffer is missing');
          throw new BadRequestException('Image file buffer is missing');
        }

        // Ensure container exists before uploading with public access for event banners
        await this.spacesService.ensureContainerExists(bucketName, true);

        // Generate unique file path
        const fileExtension = imageFile.originalname.split('.').pop() || 'jpg';
        const fileName = `events/${uuidv4()}.${fileExtension}`;

        this.logger.log(`Uploading new image to S3: ${bucketName}/${fileName}`);

        // Upload new image to S3
        const uploadResult = await this.spacesService.uploadFileFromBuffer(
          bucketName,
          fileName,
          imageFile.buffer,
          imageFile.mimetype,
          true, // Make public
        );

        imageUrl = uploadResult.url;
        this.logger.log(
          `New event banner image uploaded successfully to: ${imageUrl}`,
        );

        // Delete old image from S3 if it exists and is different from the new one
        if (oldImageUrl && oldImageUrl !== imageUrl) {
          try {
            // Extract file path from the old image URL
            // URL format: https://bucket-name.nyc3.digitaloceanspaces.com/events/filename.jpg
            const urlObj = new URL(oldImageUrl);
            const filePath = urlObj.pathname.substring(1); // Remove leading '/'
            const oldBucketName =
              this.spacesService.extractBucketNameFromUrl(oldImageUrl);

            if (oldBucketName && filePath) {
              this.logger.log(
                `Deleting old image from S3: ${oldBucketName}/${filePath}`,
              );
              await this.spacesService.deleteFile(oldBucketName, filePath);
              this.logger.log(`Old image deleted successfully: ${oldImageUrl}`);
            } else {
              this.logger.warn(
                `Could not extract bucket name or file path from old image URL: ${oldImageUrl}`,
              );
            }
          } catch (deleteError) {
            // Log error but don't fail the update if old image deletion fails
            this.logger.error(
              `Failed to delete old image ${oldImageUrl}: ${deleteError.message}`,
            );
          }
        }
      } catch (error) {
        this.logger.error(
          `Failed to upload event banner image: ${error.message}`,
          error instanceof Error ? error.stack : undefined,
        );
        // If imageUrl was provided in DTO, use it; otherwise fail
        if (!dto.imageUrl) {
          throw new BadRequestException(
            `Failed to upload event banner image: ${error.message}`,
          );
        }
        // If imageUrl was provided, continue with that instead
        imageUrl = dto.imageUrl;
        this.logger.warn(
          `Image upload failed, using provided imageUrl: ${dto.imageUrl}`,
        );
      }
    }

    // Validate organizationId if visibility is being changed to private
    if (dto.visibility === EventVisibility.PRIVATE) {
      if (!dto.organizationId && !entity.organizationId) {
        throw new BadRequestException(
          'Organization ID is required for private events',
        );
      }
    }

    // Update entity with new data
    Object.assign(entity, {
      ...dto,
      startTime: dto.startTime ? new Date(dto.startTime) : entity.startTime,
      endTime: dto.endTime ? new Date(dto.endTime) : entity.endTime,
      imageUrl, // Use the new uploaded image URL or keep existing one
      // Only update organizationId if explicitly provided in DTO
      ...(dto.organizationId !== undefined && {
        organizationId: dto.organizationId,
      }),
    });

    const saved = await this.repo.save(entity);
    this.logger.log(
      `Event updated with ID: ${saved.id}, imageUrl: ${saved.imageUrl || 'null'}`,
    );

    // Count registered users
    const registeredCount = await this.regRepo.count({
      where: {
        eventId: id,
        status: EventRegistrationStatus.REGISTERED,
      },
    });

    return this.map(saved, registeredCount);
  }

  async remove(id: string): Promise<void> {
    const entity = await this.repo.findOne({ where: { id } });
    if (!entity) return;
    await this.repo.remove(entity);
  }

  /**
   * Updates a single event's status if it has passed
   */
  private async updateEventStatusIfNeeded(eventId: string): Promise<void> {
    try {
      const event = await this.repo.findOne({ where: { id: eventId } });
      if (!event) return;

      const now = new Date();

      // If event has ended and is still scheduled/published, update to completed
      if (
        event.endTime <= now &&
        (event.status === EventStatus.SCHEDULED ||
          event.status === EventStatus.PUBLISHED)
      ) {
        await this.repo.update(eventId, { status: EventStatus.COMPLETED });
        this.logger.debug(`Updated event ${eventId} status to 'completed'`);
      }
    } catch (error) {
      this.logger.error(`Error updating event ${eventId} status:`, error);
    }
  }

  private map = (
    e: Event,
    registeredCount: number = 0,
    participants?: EventParticipantDto[],
  ): EventResponseDto => {
    const seatsRemaining =
      e.capacity != null ? Math.max(0, e.capacity - registeredCount) : null;
    const isFull = e.capacity != null ? seatsRemaining === 0 : false;

    // Convert priceCents to price (decimal)
    const price = e.priceCents != null ? e.priceCents / 100 : null;

    return {
      id: e.id,
      title: e.title,
      description: e.description ?? null,
      type: e.type,
      hostId: e.hostId ?? null,
      hostName: e.hostName,
      hostRole: e.hostRole,
      meetingLink: e.meetingLink ?? null,
      meetingId: e.meetingId ?? null,
      meetingPasscode: e.meetingPasscode ?? null,
      meetingPlatform: e.meetingPlatform ?? null,
      imageUrl: e.imageUrl ?? null,
      stripePriceId: e.stripePriceId ?? null,
      startTime: e.startTime.toISOString(),
      endTime: e.endTime.toISOString(),
      capacity: e.capacity ?? null,
      seatsRemaining,
      isFull,
      priceCents: e.priceCents ?? null,
      price, // Add price field (converted from priceCents)
      currency: e.currency,
      registrationRequired: e.registrationRequired,
      visibility: e.visibility,
      status: e.status,
      format: e.format,
      accessType: e.accessType,
      organizationId: e.organizationId ?? null, // Add organizationId
      participants: participants,
      createdAt: e.createdAt.toISOString(),
      updatedAt: e.updatedAt.toISOString(),
    };
  };
}
