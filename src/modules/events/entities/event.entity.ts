import {
  Entity,
  PrimaryColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

export enum EventType {
  COACH = 'coach',
  WEBINAR = 'webinar',
  GROUP_COACHING = 'group_coaching',
}

export enum HostRole {
  LEARNER = 'learner',
  INSTRUCTOR = 'instructor',
  COMPANY_ADMIN = 'company_admin',
}

export enum EventStatus {
  PUBLISHED = 'published',
  SCHEDULED = 'scheduled',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

export enum EventVisibility {
  PUBLIC = 'public',
  ORG = 'org',
  PRIVATE = 'private',
}

export enum EventFormat {
  ONLINE = 'online',
  IN_PERSON = 'in_person',
  HYBRID = 'hybrid',
}

export enum MeetingPlatform {
  GOOGLE_MEET = 'google_meet',
  MICROSOFT_TEAMS = 'microsoft_teams',
  ZOOM = 'zoom',
  CUSTOM = 'custom',
}

export enum EventAccessType {
  FREE = 'free',
  PAID = 'paid',
}

@Entity('events')
@Index(['startTime'])
@Index(['type'])
@Index(['hostRole'])
@Index(['organizationId'])
@Index(['visibility', 'organizationId'])
export class Event {
  @PrimaryColumn({
    type: 'uuid',
    name: 'id',
    default: () => 'gen_random_uuid()',
  })
  id: string;

  @Column({ type: 'varchar', length: 200, name: 'title' })
  title: string;

  @Column({ type: 'text', nullable: true, name: 'description' })
  description?: string | null;

  @Column({ type: 'enum', enum: EventType, name: 'type' })
  type: EventType;

  @Column({ type: 'uuid', nullable: true, name: 'host_id' })
  hostId?: string | null;

  @Column({ type: 'varchar', length: 120, name: 'host_name' })
  hostName: string;

  @Column({ type: 'enum', enum: HostRole, name: 'host_role' })
  hostRole: HostRole;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
    name: 'meeting_link',
  })
  meetingLink?: string | null;

  @Column({ type: 'varchar', length: 255, nullable: true, name: 'meeting_id' })
  meetingId?: string | null;

  @Column({
    type: 'varchar',
    length: 255,
    nullable: true,
    name: 'meeting_passcode',
  })
  meetingPasscode?: string | null;

  @Column({
    type: 'enum',
    enum: MeetingPlatform,
    nullable: true,
    name: 'meeting_platform',
  })
  meetingPlatform?: MeetingPlatform | null;

  @Column({ type: 'varchar', length: 500, nullable: true, name: 'image_url' })
  imageUrl?: string | null;

  @Column({
    type: 'varchar',
    length: 120,
    nullable: true,
    name: 'stripe_price_id',
  })
  stripePriceId?: string | null;

  @Column({ type: 'timestamptz', name: 'start_time' })
  startTime: Date;

  @Column({ type: 'timestamptz', name: 'end_time' })
  endTime: Date;

  @Column({ type: 'int', nullable: true, name: 'capacity' })
  capacity?: number | null;

  @Column({ type: 'int', nullable: true, name: 'price_cents' })
  priceCents?: number | null;

  @Column({ type: 'char', length: 3, default: 'USD', name: 'currency' })
  currency: string;

  @Column({ type: 'boolean', default: true, name: 'registration_required' })
  registrationRequired: boolean;

  @Column({
    type: 'enum',
    enum: EventVisibility,
    default: EventVisibility.PUBLIC,
    name: 'visibility',
  })
  visibility: EventVisibility;

  @Column({
    type: 'enum',
    enum: EventStatus,
    default: EventStatus.SCHEDULED,
    name: 'status',
  })
  status: EventStatus;

  @Column({
    type: 'enum',
    enum: EventFormat,
    default: EventFormat.ONLINE,
    name: 'format',
  })
  format: EventFormat;

  @Column({
    type: 'enum',
    enum: EventAccessType,
    default: EventAccessType.FREE,
    name: 'access_type',
  })
  accessType: EventAccessType;

  @Column({ type: 'uuid', nullable: true, name: 'organization_id' })
  organizationId?: string | null;

  @CreateDateColumn({ type: 'timestamptz', name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ type: 'timestamptz', name: 'updated_at' })
  updatedAt: Date;
}
