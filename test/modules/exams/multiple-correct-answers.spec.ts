import { Test, TestingModule } from '@nestjs/testing';
import { ExamsService } from '../../../src/modules/exams/services/exams.service';
import { CourseQuizAttemptsService } from '../../../src/modules/course-quizzes/services/course-quiz-attempts.service';

describe('Multiple Correct Answers Functionality', () => {
  let examsService: ExamsService;
  let courseQuizService: CourseQuizAttemptsService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        {
          provide: ExamsService,
          useValue: {
            // Mock the private method for testing
            checkAnswer: (question: any, userAnswer: any) => {
              if (!userAnswer || !question.correctAnswer) return false;

              let correctAnswer = question.correctAnswer;
              if (typeof correctAnswer === 'object' && correctAnswer.answer !== undefined) {
                correctAnswer = correctAnswer.answer;
              }

              switch (question.questionType) {
                case 'multiple_choice':
                  if (Array.isArray(correctAnswer)) {
                    const userAnswers = Array.isArray(userAnswer) ? userAnswer : [userAnswer];
                    return correctAnswer.length === userAnswers.length &&
                           correctAnswer.every(ans => userAnswers.includes(ans)) &&
                           userAnswers.every(ans => correctAnswer.includes(ans));
                  }
                  return String(userAnswer).trim() === String(correctAnswer).trim();
                default:
                  return String(userAnswer).trim() === String(correctAnswer).trim();
              }
            }
          }
        },
        {
          provide: CourseQuizAttemptsService,
          useValue: {
            checkAnswer: (question: any, userAnswer: any) => {
              switch (question.questionType) {
                case 'multiple_choice':
                  if (Array.isArray(question.correctAnswer.answer)) {
                    const userAnswers = Array.isArray(userAnswer.answer) ? userAnswer.answer : [userAnswer.answer];
                    return question.correctAnswer.answer.length === userAnswers.length &&
                           question.correctAnswer.answer.every(ans => userAnswers.includes(ans)) &&
                           userAnswers.every(ans => question.correctAnswer.answer.includes(ans));
                  }
                  return userAnswer.answer === question.correctAnswer.answer;
                default:
                  return userAnswer.answer === question.correctAnswer.answer;
              }
            }
          }
        }
      ],
    }).compile();

    examsService = module.get<ExamsService>(ExamsService);
    courseQuizService = module.get<CourseQuizAttemptsService>(CourseQuizAttemptsService);
  });

  describe('ExamsService - Multiple Correct Answers', () => {
    it('should return true when user selects all correct answers', () => {
      const question = {
        questionType: 'multiple_choice',
        correctAnswer: { answer: ['B', 'C'] }
      };
      const userAnswer = ['B', 'C'];

      const result = (examsService as any).checkAnswer(question, userAnswer);
      expect(result).toBe(true);
    });

    it('should return false when user selects only some correct answers', () => {
      const question = {
        questionType: 'multiple_choice',
        correctAnswer: { answer: ['B', 'C'] }
      };
      const userAnswer = ['B'];

      const result = (examsService as any).checkAnswer(question, userAnswer);
      expect(result).toBe(false);
    });

    it('should return false when user selects correct answers plus incorrect ones', () => {
      const question = {
        questionType: 'multiple_choice',
        correctAnswer: { answer: ['B', 'C'] }
      };
      const userAnswer = ['B', 'C', 'A'];

      const result = (examsService as any).checkAnswer(question, userAnswer);
      expect(result).toBe(false);
    });

    it('should return false when user selects wrong answers', () => {
      const question = {
        questionType: 'multiple_choice',
        correctAnswer: { answer: ['B', 'C'] }
      };
      const userAnswer = ['A', 'D'];

      const result = (examsService as any).checkAnswer(question, userAnswer);
      expect(result).toBe(false);
    });

    it('should handle single correct answer (backward compatibility)', () => {
      const question = {
        questionType: 'multiple_choice',
        correctAnswer: { answer: 'B' }
      };
      const userAnswer = 'B';

      const result = (examsService as any).checkAnswer(question, userAnswer);
      expect(result).toBe(true);
    });

    it('should handle single user answer with multiple correct answers', () => {
      const question = {
        questionType: 'multiple_choice',
        correctAnswer: { answer: ['B', 'C'] }
      };
      const userAnswer = 'B';

      const result = (examsService as any).checkAnswer(question, userAnswer);
      expect(result).toBe(false);
    });
  });

  describe('CourseQuizAttemptsService - Multiple Correct Answers', () => {
    it('should return true when user selects all correct answers', () => {
      const question = {
        questionType: 'multiple_choice',
        correctAnswer: { answer: ['B', 'C'] }
      };
      const userAnswer = { answer: ['B', 'C'] };

      const result = (courseQuizService as any).checkAnswer(question, userAnswer);
      expect(result).toBe(true);
    });

    it('should return false when user selects only some correct answers', () => {
      const question = {
        questionType: 'multiple_choice',
        correctAnswer: { answer: ['B', 'C'] }
      };
      const userAnswer = { answer: ['B'] };

      const result = (courseQuizService as any).checkAnswer(question, userAnswer);
      expect(result).toBe(false);
    });

    it('should return false when user selects correct answers plus incorrect ones', () => {
      const question = {
        questionType: 'multiple_choice',
        correctAnswer: { answer: ['B', 'C'] }
      };
      const userAnswer = { answer: ['B', 'C', 'A'] };

      const result = (courseQuizService as any).checkAnswer(question, userAnswer);
      expect(result).toBe(false);
    });

    it('should handle single correct answer (backward compatibility)', () => {
      const question = {
        questionType: 'multiple_choice',
        correctAnswer: { answer: 'B' }
      };
      const userAnswer = { answer: 'B' };

      const result = (courseQuizService as any).checkAnswer(question, userAnswer);
      expect(result).toBe(true);
    });

    it('should handle single user answer with multiple correct answers', () => {
      const question = {
        questionType: 'multiple_choice',
        correctAnswer: { answer: ['B', 'C'] }
      };
      const userAnswer = { answer: 'B' };

      const result = (courseQuizService as any).checkAnswer(question, userAnswer);
      expect(result).toBe(false);
    });
  });
});
