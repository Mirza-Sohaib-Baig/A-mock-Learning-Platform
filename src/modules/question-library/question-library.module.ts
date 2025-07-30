import { Module } from '@nestjs/common';
import { QuestionLibraryService } from './question-library.service';
import { QuestionLibraryController } from './question-library.controller';

@Module({
  controllers: [QuestionLibraryController],
  providers: [QuestionLibraryService],
})
export class QuestionLibraryModule {}
