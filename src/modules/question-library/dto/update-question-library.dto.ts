import { PartialType } from '@nestjs/swagger';
import { CreateQuestionLibraryDto } from './create-question-library.dto';

export class UpdateQuestionLibraryDto extends PartialType(
  CreateQuestionLibraryDto,
) {}
