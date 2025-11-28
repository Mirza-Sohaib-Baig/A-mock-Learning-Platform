import { ApiProperty } from '@nestjs/swagger';

export class FileDto {
  @ApiProperty({ description: 'File title' })
  title: string;

  @ApiProperty({
    description: 'File type (lecture, video, project, quiz, etc.)',
  })
  type: string;

  @ApiProperty({ description: 'File path within the course structure' })
  path: string;

  @ApiProperty({
    description:
      'Whether the file is locked (requires pre-assessment completion)',
    required: false,
  })
  isLocked?: boolean;
}

export class LessonDto {
  @ApiProperty({ description: 'Lesson title' })
  title: string;

  @ApiProperty({ description: 'Lesson description' })
  description: string;

  @ApiProperty({ description: 'Files in this lesson', type: [FileDto] })
  files: FileDto[];

  @ApiProperty({
    description:
      'Whether the lesson is locked (requires pre-assessment completion)',
    required: false,
  })
  isLocked?: boolean;
}

export class ModuleDto {
  @ApiProperty({ description: 'Module title' })
  title: string;

  @ApiProperty({ description: 'Module description' })
  description: string;

  @ApiProperty({ description: 'Lessons in this module', type: [LessonDto] })
  lessons: LessonDto[];

  @ApiProperty({
    description:
      'Whether the module is locked (requires pre-assessment completion)',
    required: false,
  })
  isLocked?: boolean;
}

export class CourseManifestDto {
  @ApiProperty({ description: 'Course title' })
  title: string;

  @ApiProperty({ description: 'Course modules', type: [ModuleDto] })
  modules: ModuleDto[];
}

export class CourseOutlineDataDto {
  @ApiProperty({ description: 'Course ID' })
  courseId: string;

  @ApiProperty({ description: 'Course title' })
  title: string;

  @ApiProperty({ description: 'Course description' })
  description: string;

  @ApiProperty({
    description: 'Course structure manifest',
    type: CourseManifestDto,
  })
  manifest: CourseManifestDto;
}

export class CourseOutlineResponseDto {
  @ApiProperty({ description: 'Success status' })
  success: boolean;

  @ApiProperty({
    description: 'Course outline data',
    type: CourseOutlineDataDto,
  })
  data: CourseOutlineDataDto;
}
