import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CourseQuiz, CourseQuizStatus } from '../entities/course-quiz.entity';
import { CreateCourseQuizDto } from '../dto/create-course-quiz.dto';

@Injectable()
export class CourseQuizzesService {
  constructor(
    @InjectRepository(CourseQuiz)
    private readonly courseQuizRepository: Repository<CourseQuiz>,
  ) {}

  async create(createDto: CreateCourseQuizDto, createdBy: string): Promise<CourseQuiz> {
    const quiz = this.courseQuizRepository.create({
      ...createDto,
      createdBy,
    });

    return await this.courseQuizRepository.save(quiz);
  }

  async findAll(courseId?: string): Promise<CourseQuiz[]> {
    const where: any = {};
    if (courseId) {
      where.courseId = courseId;
    }

    return await this.courseQuizRepository.find({
      where,
      relations: ['course', 'creator'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(quizId: string): Promise<CourseQuiz> {
    const quiz = await this.courseQuizRepository.findOne({
      where: { quizId },
      relations: ['course', 'creator'],
    });

    if (!quiz) {
      throw new NotFoundException('Course quiz not found');
    }

    return quiz;
  }

  async findByCourseAndLesson(courseId: string, lessonSlug: string): Promise<CourseQuiz[]> {
    return await this.courseQuizRepository.find({
      where: { courseId, lessonSlug },
      relations: ['course'],
      order: { order: 'ASC' },
    });
  }

  async update(quizId: string, updateDto: Partial<CreateCourseQuizDto>): Promise<CourseQuiz> {
    const quiz = await this.findOne(quizId);

    // Don't allow updating published quizzes
    if (quiz.status === CourseQuizStatus.PUBLISHED) {
      throw new BadRequestException('Cannot update published quiz');
    }

    Object.assign(quiz, updateDto);
    return await this.courseQuizRepository.save(quiz);
  }

  async publish(quizId: string): Promise<CourseQuiz> {
    const quiz = await this.findOne(quizId);
    quiz.status = CourseQuizStatus.PUBLISHED;
    return await this.courseQuizRepository.save(quiz);
  }

  async archive(quizId: string): Promise<CourseQuiz> {
    const quiz = await this.findOne(quizId);
    quiz.status = CourseQuizStatus.ARCHIVED;
    return await this.courseQuizRepository.save(quiz);
  }

  async remove(quizId: string): Promise<void> {
    const quiz = await this.findOne(quizId);

    // Don't allow deleting published quizzes
    if (quiz.status === CourseQuizStatus.PUBLISHED) {
      throw new BadRequestException('Cannot delete published quiz');
    }

    await this.courseQuizRepository.remove(quiz);
  }
} 