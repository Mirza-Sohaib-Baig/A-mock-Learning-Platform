import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ExamsController } from './controllers/exams.controller';
import { QuestionCategoriesController } from './controllers/question-categories.controller';
import { ExamsService } from './services/exams.service';
import { Exam } from './entities/exam.entity';
import { ExamQuestion } from './entities/exam-question.entity';
import { ExamRubric } from './entities/exam-rubric.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Exam, ExamQuestion, ExamRubric]),
  ],
  controllers: [ExamsController, QuestionCategoriesController],
  providers: [ExamsService],
  exports: [ExamsService],
})
export class ExamsModule {} 