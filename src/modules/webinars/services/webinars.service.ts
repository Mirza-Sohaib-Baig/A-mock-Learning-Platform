import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Webinar, WebinarStatus } from '../../learner/entities/webinar.entity';
import { WebinarRegistration, RegistrationStatus } from '../../learner/entities/webinar-registration.entity';
import { User } from '../../users/entities/user.entity';
import { CreateWebinarDto } from '../dto/create-webinar.dto';
import { UpdateWebinarDto } from '../dto/update-webinar.dto';
import { WebinarResponseDto } from '../dto/webinar-response.dto';
import { GoogleMeetService } from '../../meetings/services/google-meet.service';
import { MicrosoftTeamsService } from '../../meetings/services/microsoft-teams.service';
import { MeetingPlatform } from '../../../common/enums/meeting-platform.enum';

@Injectable()
export class WebinarsService {
  constructor(
    @InjectRepository(Webinar)
    private readonly webinarRepository: Repository<Webinar>,
    @InjectRepository(WebinarRegistration)
    private readonly registrationRepository: Repository<WebinarRegistration>,
    @InjectRepository(User)
    private readonly userRepository: Repository<User>,
    private readonly googleMeetService: GoogleMeetService,
    private readonly microsoftTeamsService: MicrosoftTeamsService,
  ) {}

  async create(dto: CreateWebinarDto, createdByUserId: string): Promise<WebinarResponseDto> {
    // Validate instructor exists
    const instructor = await this.userRepository.findOne({
      where: { userId: dto.instructorId },
    });

    if (!instructor) {
      throw new NotFoundException(`Instructor with ID ${dto.instructorId} not found`);
    }

    let meetingLink: string | null = dto.meetingLink || null;
    let meetingId: string | null = null;
    let passcode: string | null = null;

    // Create meeting on specified platform if platform is provided
    if (dto.meetingPlatform && !dto.meetingLink) {
      try {
        const scheduledDate = new Date(dto.scheduledDate);
        const endDate = new Date(scheduledDate.getTime() + dto.duration * 60000);

        const meetingOptions = {
          title: dto.title,
          description: dto.description ?? undefined,
          startTime: scheduledDate,
          endTime: endDate,
        };

        let meetingDetails;
        if (dto.meetingPlatform === MeetingPlatform.GOOGLE_MEET) {
          meetingDetails = await this.googleMeetService.createMeeting(meetingOptions);
        } else if (dto.meetingPlatform === MeetingPlatform.MICROSOFT_TEAMS) {
          meetingDetails = await this.microsoftTeamsService.createMeeting(meetingOptions);
        }

        if (meetingDetails) {
          meetingLink = meetingDetails.meetingLink;
          meetingId = meetingDetails.meetingId;
          passcode = meetingDetails.passcode || null;
        }
      } catch (error) {
        console.error('Failed to create meeting:', error);
        // Don't fail webinar creation if meeting creation fails
      }
    }

    const webinar = new Webinar();
    webinar.title = dto.title;
    webinar.description = dto.description ?? null;
    webinar.scheduledDate = new Date(dto.scheduledDate);
    webinar.duration = dto.duration;
    webinar.instructorId = dto.instructorId;
    webinar.maxCapacity = dto.maxCapacity || 100;
    webinar.status = dto.status || WebinarStatus.SCHEDULED;
    webinar.meetingLink = meetingLink ?? null;
    webinar.meetingId = meetingId ?? null;
    webinar.passcode = passcode ?? null;
    webinar.meetingPlatform = dto.meetingPlatform || (dto.meetingLink ? MeetingPlatform.CUSTOM : null);
    webinar.imageUrl = dto.imageUrl ?? null;
    webinar.currentRegistrations = 0;

    const saved = await this.webinarRepository.save(webinar);
    // Handle case where save returns an array (shouldn't happen with single entity)
    const savedWebinar = Array.isArray(saved) ? saved[0] : saved;
    return this.mapToDto(savedWebinar);
  }

  async findAll(userId?: string): Promise<WebinarResponseDto[]> {
    const webinars = await this.webinarRepository.find({
      relations: ['instructor'],
      order: { scheduledDate: 'ASC' },
    });

    const dtos = await Promise.all(
      webinars.map(async (webinar) => {
        const dto = this.mapToDto(webinar);
        if (userId) {
          const registration = await this.registrationRepository.findOne({
            where: { webinarId: webinar.webinarId, userId },
          });
          if (registration) {
            dto.registrationStatus = registration.registrationStatus;
            dto.isRegistered = true;
          }
        }
        return dto;
      }),
    );

    return dtos;
  }

  async findOne(id: string, userId?: string): Promise<WebinarResponseDto> {
    const webinar = await this.webinarRepository.findOne({
      where: { webinarId: id },
      relations: ['instructor'],
    });

    if (!webinar) {
      throw new NotFoundException(`Webinar with ID ${id} not found`);
    }

    const dto = this.mapToDto(webinar);

    if (userId) {
      const registration = await this.registrationRepository.findOne({
        where: { webinarId: id, userId },
      });
      if (registration) {
        dto.registrationStatus = registration.registrationStatus;
        dto.isRegistered = true;
      }
    }

    return dto;
  }

  async update(id: string, dto: UpdateWebinarDto): Promise<WebinarResponseDto> {
    const webinar = await this.webinarRepository.findOne({
      where: { webinarId: id },
      relations: ['instructor'],
    });

    if (!webinar) {
      throw new NotFoundException(`Webinar with ID ${id} not found`);
    }

    // If instructor is being changed, validate it exists
    if (dto.instructorId && dto.instructorId !== webinar.instructorId) {
      const instructor = await this.userRepository.findOne({
        where: { userId: dto.instructorId },
      });

      if (!instructor) {
        throw new NotFoundException(`Instructor with ID ${dto.instructorId} not found`);
      }
    }

    // Update meeting if platform or time changed
    if (dto.meetingPlatform && webinar.meetingId && !dto.meetingLink) {
      try {
        const scheduledDate = dto.scheduledDate ? new Date(dto.scheduledDate) : webinar.scheduledDate;
        const duration = dto.duration || webinar.duration;
        const endDate = new Date(scheduledDate.getTime() + duration * 60000);

        const meetingOptions = {
          title: dto.title || webinar.title,
          description: (dto.description ?? webinar.description) ?? undefined,
          startTime: scheduledDate,
          endTime: endDate,
        };

        let meetingDetails;
        if (dto.meetingPlatform === MeetingPlatform.GOOGLE_MEET) {
          meetingDetails = await this.googleMeetService.updateMeeting(webinar.meetingId, meetingOptions);
        } else if (dto.meetingPlatform === MeetingPlatform.MICROSOFT_TEAMS) {
          meetingDetails = await this.microsoftTeamsService.updateMeeting(webinar.meetingId, meetingOptions);
        }

        if (meetingDetails) {
          webinar.meetingLink = meetingDetails.meetingLink;
          webinar.meetingId = meetingDetails.meetingId;
          webinar.passcode = meetingDetails.passcode || null;
        }
      } catch (error) {
        console.error('Failed to update meeting:', error);
      }
    }

    // Update webinar fields
    if (dto.title !== undefined) webinar.title = dto.title;
    if (dto.description !== undefined) webinar.description = dto.description;
    if (dto.scheduledDate) webinar.scheduledDate = new Date(dto.scheduledDate);
    if (dto.duration !== undefined) webinar.duration = dto.duration;
    if (dto.instructorId) webinar.instructorId = dto.instructorId;
    if (dto.maxCapacity !== undefined) webinar.maxCapacity = dto.maxCapacity;
    if (dto.status) webinar.status = dto.status;
    if (dto.imageUrl !== undefined) webinar.imageUrl = dto.imageUrl;
    if (dto.meetingLink !== undefined) webinar.meetingLink = dto.meetingLink;
    if (dto.meetingPlatform !== undefined) {
      webinar.meetingPlatform = dto.meetingPlatform || (dto.meetingLink ? MeetingPlatform.CUSTOM : null);
    }

    const saved = await this.webinarRepository.save(webinar);
    // Handle case where save returns an array (shouldn't happen with single entity)
    const savedWebinar = Array.isArray(saved) ? saved[0] : saved;

    // Reload with relations for response
    const updatedWebinar = await this.webinarRepository.findOne({
      where: { webinarId: id },
      relations: ['instructor'],
    });

    return this.mapToDto(updatedWebinar!);
  }

  async remove(id: string): Promise<void> {
    const webinar = await this.webinarRepository.findOne({
      where: { webinarId: id },
    });

    if (!webinar) {
      throw new NotFoundException(`Webinar with ID ${id} not found`);
    }

    // Delete meeting if it exists
    if (webinar.meetingId && webinar.meetingPlatform) {
      try {
        if (webinar.meetingPlatform === MeetingPlatform.GOOGLE_MEET) {
          await this.googleMeetService.deleteMeeting(webinar.meetingId);
        } else if (webinar.meetingPlatform === MeetingPlatform.MICROSOFT_TEAMS) {
          await this.microsoftTeamsService.deleteMeeting(webinar.meetingId);
        }
      } catch (error) {
        console.error('Failed to delete meeting:', error);
        // Continue with webinar deletion even if meeting deletion fails
      }
    }

    await this.webinarRepository.remove(webinar);
  }

  private mapToDto(webinar: Webinar): WebinarResponseDto {
    return {
      webinarId: webinar.webinarId,
      title: webinar.title,
      description: webinar.description,
      scheduledDate: webinar.scheduledDate.toISOString(),
      duration: webinar.duration,
      instructorId: webinar.instructorId,
      instructorName:
        webinar.instructor?.firstName && webinar.instructor?.lastName
          ? `${webinar.instructor.firstName} ${webinar.instructor.lastName}`
          : webinar.instructor?.email || 'Unknown Instructor',
      meetingLink: webinar.meetingLink,
      meetingId: webinar.meetingId,
      passcode: webinar.passcode,
      meetingPlatform: webinar.meetingPlatform,
      maxCapacity: webinar.maxCapacity,
      currentRegistrations: webinar.currentRegistrations,
      availableSlots: webinar.availableSlots,
      status: webinar.status,
      imageUrl: webinar.imageUrl,
      createdAt: webinar.createdAt.toISOString(),
      updatedAt: webinar.updatedAt.toISOString(),
    };
  }
}

