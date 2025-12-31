import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCaseNoteDto {
  @ApiProperty({
    description: 'Content of the note',
    example: 'Student informed; make-up session scheduled.',
  })
  @IsString({ message: 'Content must be a string' })
  @IsNotEmpty({ message: 'Content is required' })
  content: string;
}

