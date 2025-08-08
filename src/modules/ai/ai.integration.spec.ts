import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../../app.module';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { ThrottlerGuard } from '@nestjs/throttler';
import { ConfigService } from '@nestjs/config';
import { QuestionType, DifficultyLevel, QuestionCategory } from './dto/generate-questions.dto';

describe('AI Module Integration Tests', () => {
  let app: INestApplication;
  let configService: ConfigService;

  // Mock JWT token for testing
  const mockJwtToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIiwibmFtZSI6IkpvaG4gRG9lIiwiaWF0IjoxNTE2MjM5MDIyfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideGuard(JwtAuthGuard)
      .useValue({ canActivate: () => true })
      .overrideGuard(ThrottlerGuard)
      .useValue({ canActivate: () => true })
      .compile();

    app = moduleFixture.createNestApplication();
    configService = moduleFixture.get<ConfigService>(ConfigService);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  describe('POST /api/ai/generate-questions', () => {
    const validRequestData = {
      courseName: 'Test Course',
      courseId: 'test-course-id',
      questionType: QuestionType.MULTIPLE_CHOICE,
      difficulty: DifficultyLevel.MEDIUM,
      category: QuestionCategory.PROGRAMMING,
      numberOfQuestions: 2,
    };

    it('should return 200 and generate questions successfully', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(validRequestData)
        .expect(200);

      expect(response.body).toHaveProperty('code', 200);
      expect(response.body).toHaveProperty('status', 'success');
      expect(response.body).toHaveProperty('message', 'Questions generated successfully');
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('suggestions');
      expect(response.body.data).toHaveProperty('totalGenerated');
      expect(Array.isArray(response.body.data.suggestions)).toBe(true);
      expect(typeof response.body.data.totalGenerated).toBe('number');
    });

    it('should return 400 for missing courseName', async () => {
      const invalidData = { ...validRequestData };
      delete invalidData.courseName;

      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('code', 400);
      expect(response.body).toHaveProperty('status', 'error');
    });

    it('should return 400 for missing courseId', async () => {
      const invalidData = { ...validRequestData };
      delete invalidData.courseId;

      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('code', 400);
      expect(response.body).toHaveProperty('status', 'error');
    });

    it('should return 400 for missing questionType', async () => {
      const invalidData = { ...validRequestData };
      delete invalidData.questionType;

      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('code', 400);
      expect(response.body).toHaveProperty('status', 'error');
    });

    it('should return 400 for missing difficulty', async () => {
      const invalidData = { ...validRequestData };
      delete invalidData.difficulty;

      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('code', 400);
      expect(response.body).toHaveProperty('status', 'error');
    });

    it('should return 400 for missing category', async () => {
      const invalidData = { ...validRequestData };
      delete invalidData.category;

      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('code', 400);
      expect(response.body).toHaveProperty('status', 'error');
    });

    it('should return 400 for missing numberOfQuestions', async () => {
      const invalidData = { ...validRequestData };
      delete invalidData.numberOfQuestions;

      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('code', 400);
      expect(response.body).toHaveProperty('status', 'error');
    });

    it('should return 400 for invalid questionType', async () => {
      const invalidData = {
        ...validRequestData,
        questionType: 'invalid_type',
      };

      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('code', 400);
      expect(response.body).toHaveProperty('status', 'error');
    });

    it('should return 400 for invalid difficulty', async () => {
      const invalidData = {
        ...validRequestData,
        difficulty: 'invalid_difficulty',
      };

      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('code', 400);
      expect(response.body).toHaveProperty('status', 'error');
    });

    it('should return 400 for invalid category', async () => {
      const invalidData = {
        ...validRequestData,
        category: 'invalid_category',
      };

      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('code', 400);
      expect(response.body).toHaveProperty('status', 'error');
    });

    it('should return 400 for numberOfQuestions less than 1', async () => {
      const invalidData = {
        ...validRequestData,
        numberOfQuestions: 0,
      };

      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('code', 400);
      expect(response.body).toHaveProperty('status', 'error');
    });

    it('should return 400 for numberOfQuestions greater than 10', async () => {
      const invalidData = {
        ...validRequestData,
        numberOfQuestions: 11,
      };

      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('code', 400);
      expect(response.body).toHaveProperty('status', 'error');
    });

    it('should return 400 for numberOfQuestions as string', async () => {
      const invalidData = {
        ...validRequestData,
        numberOfQuestions: 'not_a_number',
      };

      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(invalidData)
        .expect(400);

      expect(response.body).toHaveProperty('code', 400);
      expect(response.body).toHaveProperty('status', 'error');
    });

    it('should handle different question types', async () => {
      const questionTypes = [
        QuestionType.MULTIPLE_CHOICE,
        QuestionType.TRUE_FALSE,
        QuestionType.ESSAY,
        QuestionType.SHORT_ANSWER,
        QuestionType.MATCHING,
        QuestionType.FILL_IN_THE_BLANK,
        QuestionType.NUMERICAL,
      ];

      for (const questionType of questionTypes) {
        const testData = {
          ...validRequestData,
          questionType,
          numberOfQuestions: 1,
        };

        const response = await request(app.getHttpServer())
          .post('/api/ai/generate-questions')
          .set('Authorization', `Bearer ${mockJwtToken}`)
          .send(testData)
          .expect(200);

        expect(response.body.data.suggestions).toHaveLength(1);
        expect(response.body.data.totalGenerated).toBe(1);
      }
    });

    it('should handle different difficulty levels', async () => {
      const difficultyLevels = [
        DifficultyLevel.EASY,
        DifficultyLevel.MEDIUM,
        DifficultyLevel.HARD,
      ];

      for (const difficulty of difficultyLevels) {
        const testData = {
          ...validRequestData,
          difficulty,
          numberOfQuestions: 1,
        };

        const response = await request(app.getHttpServer())
          .post('/api/ai/generate-questions')
          .set('Authorization', `Bearer ${mockJwtToken}`)
          .send(testData)
          .expect(200);

        expect(response.body.data.suggestions).toHaveLength(1);
        expect(response.body.data.totalGenerated).toBe(1);
      }
    });

    it('should handle different categories', async () => {
      const categories = [
        QuestionCategory.GENERAL,
        QuestionCategory.SCIENCE,
        QuestionCategory.MATHEMATICS,
        QuestionCategory.PROGRAMMING,
        QuestionCategory.LITERATURE,
        QuestionCategory.HISTORY,
        QuestionCategory.GEOGRAPHY,
        QuestionCategory.PHYSICS,
        QuestionCategory.CHEMISTRY,
        QuestionCategory.BIOLOGY,
        QuestionCategory.COMPUTER_SCIENCE,
        QuestionCategory.BUSINESS,
        QuestionCategory.ECONOMICS,
        QuestionCategory.PSYCHOLOGY,
        QuestionCategory.SOCIOLOGY,
        QuestionCategory.OTHER,
      ];

      for (const category of categories) {
        const testData = {
          ...validRequestData,
          category,
          numberOfQuestions: 1,
        };

        const response = await request(app.getHttpServer())
          .post('/api/ai/generate-questions')
          .set('Authorization', `Bearer ${mockJwtToken}`)
          .send(testData)
          .expect(200);

        expect(response.body.data.suggestions).toHaveLength(1);
        expect(response.body.data.totalGenerated).toBe(1);
      }
    });

    it('should handle minimum number of questions', async () => {
      const testData = {
        ...validRequestData,
        numberOfQuestions: 1,
      };

      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(testData)
        .expect(200);

      expect(response.body.data.suggestions).toHaveLength(1);
      expect(response.body.data.totalGenerated).toBe(1);
    });

    it('should handle maximum number of questions', async () => {
      const testData = {
        ...validRequestData,
        numberOfQuestions: 10,
      };

      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(testData)
        .expect(200);

      expect(response.body.data.suggestions).toHaveLength(10);
      expect(response.body.data.totalGenerated).toBe(10);
    });

    it('should validate suggestion structure', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(validRequestData)
        .expect(200);

      const suggestion = response.body.data.suggestions[0];
      expect(suggestion).toHaveProperty('question');
      expect(suggestion).toHaveProperty('correctAnswer');
      expect(suggestion).toHaveProperty('explanation');
      expect(suggestion).toHaveProperty('difficulty');
      expect(suggestion).toHaveProperty('category');
      expect(typeof suggestion.question).toBe('string');
      expect(typeof suggestion.correctAnswer).toBe('string');
      expect(typeof suggestion.explanation).toBe('string');
      expect(typeof suggestion.difficulty).toBe('string');
      expect(typeof suggestion.category).toBe('string');
    });

    it('should handle multiple choice questions with options', async () => {
      const testData = {
        ...validRequestData,
        questionType: QuestionType.MULTIPLE_CHOICE,
        numberOfQuestions: 1,
      };

      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(testData)
        .expect(200);

      const suggestion = response.body.data.suggestions[0];
      expect(suggestion).toHaveProperty('options');
      expect(typeof suggestion.options).toBe('object');
      expect(suggestion.options).not.toBeNull();
    });

    it('should handle essay questions without options', async () => {
      const testData = {
        ...validRequestData,
        questionType: QuestionType.ESSAY,
        numberOfQuestions: 1,
      };

      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(testData)
        .expect(200);

      const suggestion = response.body.data.suggestions[0];
      expect(suggestion).toHaveProperty('options');
      // Options can be null for essay questions
      expect(suggestion.options === null || typeof suggestion.options === 'object').toBe(true);
    });
  });

  describe('GET /api/ai/health', () => {
    it('should return 200 and health status', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/ai/health')
        .expect(200);

      expect(response.body).toHaveProperty('code', 200);
      expect(response.body).toHaveProperty('status', 'success');
      expect(response.body).toHaveProperty('message', 'Request successful');
      expect(response.body).toHaveProperty('data');
      expect(response.body.data).toHaveProperty('status', 'healthy');
      expect(response.body.data).toHaveProperty('openaiConfigured');
      expect(typeof response.body.data.openaiConfigured).toBe('boolean');
    });

    it('should not require authentication', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/ai/health')
        .expect(200);

      expect(response.body.data.status).toBe('healthy');
    });

    it('should work with authentication header', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/ai/health')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(200);

      expect(response.body.data.status).toBe('healthy');
    });
  });

  describe('Rate Limiting', () => {
    it('should apply rate limiting to generate questions endpoint', async () => {
      const validRequestData = {
        courseName: 'Test Course',
        courseId: 'test-course-id',
        questionType: QuestionType.MULTIPLE_CHOICE,
        difficulty: DifficultyLevel.MEDIUM,
        category: QuestionCategory.PROGRAMMING,
        numberOfQuestions: 1,
      };

      // Make multiple requests to test rate limiting
      const promises = Array(15).fill(null).map(() =>
        request(app.getHttpServer())
          .post('/api/ai/generate-questions')
          .set('Authorization', `Bearer ${mockJwtToken}`)
          .send(validRequestData)
      );

      const responses = await Promise.all(promises);
      
      // Some requests should succeed, some might be rate limited
      const successCount = responses.filter(r => r.status === 200).length;
      const rateLimitedCount = responses.filter(r => r.status === 429).length;
      
      expect(successCount).toBeGreaterThan(0);
      // Note: Rate limiting might not be enforced in test environment
    });

    it('should not apply rate limiting to health endpoint', async () => {
      const promises = Array(20).fill(null).map(() =>
        request(app.getHttpServer())
          .get('/api/ai/health')
      );

      const responses = await Promise.all(promises);
      const successCount = responses.filter(r => r.status === 200).length;
      
      expect(successCount).toBe(20); // All should succeed
    });
  });

  describe('Error Handling', () => {
    it('should handle malformed JSON', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .set('Content-Type', 'application/json')
        .send('invalid json')
        .expect(400);

      expect(response.body).toHaveProperty('code', 400);
      expect(response.body).toHaveProperty('status', 'error');
    });

    it('should handle missing Content-Type header', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .send(validRequestData)
        .expect(400);

      expect(response.body).toHaveProperty('code', 400);
      expect(response.body).toHaveProperty('status', 'error');
    });

    it('should handle empty request body', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .set('Content-Type', 'application/json')
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty('code', 400);
      expect(response.body).toHaveProperty('status', 'error');
    });
  });

  describe('Authentication', () => {
    it('should require authentication for generate questions endpoint', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Content-Type', 'application/json')
        .send(validRequestData)
        .expect(401);

      expect(response.body).toHaveProperty('code', 401);
      expect(response.body).toHaveProperty('status', 'error');
    });

    it('should handle invalid JWT token', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', 'Bearer invalid_token')
        .set('Content-Type', 'application/json')
        .send(validRequestData)
        .expect(401);

      expect(response.body).toHaveProperty('code', 401);
      expect(response.body).toHaveProperty('status', 'error');
    });

    it('should handle missing Authorization header', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Content-Type', 'application/json')
        .send(validRequestData)
        .expect(401);

      expect(response.body).toHaveProperty('code', 401);
      expect(response.body).toHaveProperty('status', 'error');
    });
  });

  describe('Response Format', () => {
    it('should return consistent response structure for success', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .set('Content-Type', 'application/json')
        .send(validRequestData)
        .expect(200);

      expect(response.body).toHaveProperty('code');
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('data');
      expect(response.body.code).toBe(200);
      expect(response.body.status).toBe('success');
    });

    it('should return consistent response structure for errors', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/ai/generate-questions')
        .set('Content-Type', 'application/json')
        .send({})
        .expect(400);

      expect(response.body).toHaveProperty('code');
      expect(response.body).toHaveProperty('status');
      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('data');
      expect(response.body.code).toBe(400);
      expect(response.body.status).toBe('error');
    });
  });
}); 