import { ApiProperty } from '@nestjs/swagger';

export class FileResponseDto {
  @ApiProperty({ example: 'module-1/lesson-1/lecture.html' })
  path: string;

  @ApiProperty({
    example:
      'https://new-course-7fc66c.nyc3.digitaloceanspaces.com/module-1/lesson-1/lecture.html',
  })
  url: string;

  @ApiProperty({ example: 1024 })
  size: number;

  @ApiProperty({ example: 'text/html' })
  contentType: string;
}
