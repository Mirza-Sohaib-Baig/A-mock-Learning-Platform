import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { QuestionLibraryService } from './question-library.service';
import { QuestionLibraryController } from './question-library.controller';
import { QuestionLibrary } from './entities/question-library.entity';
import { ExamQuestion } from '../exams/entities/exam-question.entity';

@Module({
  imports: [TypeOrmModule.forFeature([QuestionLibrary, ExamQuestion])],
  controllers: [QuestionLibraryController],
  providers: [QuestionLibraryService],
  exports: [QuestionLibraryService],
})
export class QuestionLibraryModule {}
