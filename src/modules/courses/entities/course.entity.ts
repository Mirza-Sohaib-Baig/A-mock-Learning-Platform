import {
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  OneToMany,
} from 'typeorm';
import { User } from '../../users/entities/user.entity';
import { CourseEnrollment } from './course-enrollment.entity';
import { Organization } from '../../organizations/entities/organization.entity';
import { CourseCoachAssignment } from './course-coach-assignment.entity';
// import { Assignment } from "./Assignment";
// import { Certification } from "./Certification";
// import { AccessLevel } from "./AccessLevel";
// import { LmsUser } from "./LmsUser";
// import { Organization } from "./Organization";
// import { CourseComments } from "./CourseComments";
// import { CourseProgress } from "./CourseProgress";
// import { Resource } from "./Resource";
// import { UserCertification } from "./UserCertification";

@Index('course_pkey', ['courseId'], { unique: true })
@Entity('course', { schema: 'public' })
export class Course {
  @Column('uuid', {
    primary: true,
    name: 'course_id',
    default: () => 'gen_random_uuid()',
  })
  courseId: string;

  @Column('character varying', { name: 'title', nullable: true, length: 255 })
  title: string | null;

  @Column('text', { name: 'description', nullable: true })
  description: string | null;

  @Column('text', { name: 'bucket_url', nullable: true })
  bucketUrl: string | null;

  @Column('character varying', {
    name: 'delivery_mode',
    nullable: true,
    length: 50,
  })
  deliveryMode: string | null;

  @Column('text', { name: 'github_repo_url', nullable: true })
  githubRepoUrl: string | null;

  @Column('timestamp without time zone', {
    name: 'date_created',
    nullable: true,
    default: () => 'now()',
  })
  dateCreated: Date | null;

  @Column('timestamp without time zone', {
    name: 'updated_at',
    nullable: true,
    default: () => 'now()',
  })
  updatedAt: Date | null;

  @Column('text', { name: 'image_url', nullable: true })
  imageUrl: string | null;

  @Column('integer', { name: 'duration', nullable: true, default: () => '0' })
  duration: number | null;

  @Column('character varying', { name: 'level', nullable: true, length: 50 })
  level: string | null;

  @Column('character varying', { name: 'language', nullable: true, length: 50 })
  language: string | null;

  @Column('jsonb', { name: 'manifest', nullable: true })
  manifest: any | null;

  @Column('uuid', { name: 'created_by', nullable: true })
  createdBy: string;

  @Column('uuid', { name: 'organization_id', nullable: true })
  organizationId: string | null;

  @Column('boolean', {
    name: 'is_instructor_led',
    nullable: true,
    default: () => 'false',
  })
  isInstructorLed: boolean | null;

  // @OneToMany(() => Assignment, (assignment) => assignment.course)
  // assignments: Assignment[];

  // @OneToMany(() => Certification, (certification) => certification.course)
  // certifications: Certification[];

  // @OneToMany(() => Certification, (certification) => certification.publicCourse)
  // certifications2: Certification[];

  // @ManyToOne(() => AccessLevel, (accessLevel) => accessLevel.courses, {
  //   onDelete: "SET NULL",
  // })
  // @JoinColumn([
  //   { name: "access_level_id", referencedColumnName: "accessLevelId" },
  // ])
  // accessLevel: AccessLevel;

  @ManyToOne(() => User)
  @JoinColumn([{ name: 'instructor_id', referencedColumnName: 'userId' }])
  instructor: User;

  @ManyToOne(() => User)
  @JoinColumn([{ name: 'created_by', referencedColumnName: 'userId' }])
  creator: User;

  // Course enrollments relationship
  @OneToMany(() => CourseEnrollment, (enrollment) => enrollment.course)
  enrollments: CourseEnrollment[];

  @ManyToOne(() => Organization, (organization) => organization.courses, {
    onDelete: 'CASCADE',
  })
  @JoinColumn([
    { name: 'organization_id', referencedColumnName: 'organizationId' },
  ])
  organization: Organization;

  // Course coach assignments relationship
  @OneToMany(
    () => CourseCoachAssignment,
    (assignment) => assignment.course,
  )
  coachAssignments: CourseCoachAssignment[];

  // @OneToMany(() => CourseComments, (courseComments) => courseComments.course)
  // courseComments: CourseComments[];

  // @OneToMany(() => CourseProgress, (courseProgress) => courseProgress.course)
  // courseProgresses: CourseProgress[];

  // @OneToMany(
  //   () => CourseProgress,
  //   (courseProgress) => courseProgress.publicCourse
  // )
  // courseProgresses2: CourseProgress[];

  // @OneToMany(() => Resource, (resource) => resource.courseReference)
  // resources: Resource[];

  // @OneToMany(
  //   () => UserCertification,
  //   (userCertification) => userCertification.course
  // )
  // userCertifications: UserCertification[];
}
