import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule } from '@nestjs/config';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as request from 'supertest';
import { LearnerResourcesModule } from '../../../../src/modules/learner/resources/learner-resources.module';
import { Resource, ResourceFormat } from '../../../../src/modules/resources/entities/resource.entity';
import { UserResourceInteraction, InteractionType } from '../../../../src/modules/learner/resources/entities/user-resource-interaction.entity';
import { User } from '../../../../src/modules/users/entities/user.entity';
import { Course } from '../../../../src/modules/courses/entities/course.entity';
import { Category, CategoryType } from '../../../../src/modules/categories/entities/category.entity';
import { Attachment } from '../../../../src/modules/attachments/entities/attachment.entity';
import { AttachmentsService } from '../../../../src/modules/attachments/services/attachments.service';

describe('LearnerResourcesModule (Integration)', () => {
  let app: INestApplication;
  let resourceRepository: Repository<Resource>;
  let interactionRepository: Repository<UserResourceInteraction>;
  let userRepository: Repository<User>;
  let courseRepository: Repository<Course>;
  let categoryRepository: Repository<Category>;
  let attachmentRepository: Repository<Attachment>;
  let attachmentsService: AttachmentsService;

  const mockUser = {
    userId: 'user-123',
    firstName: 'John',
    lastName: 'Doe',
    email: 'john@test.com',
    password: 'hashedPassword',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockCategory = {
    categoryId: 'cat-123',
    name: 'Test Category',
    description: 'Test description',
    type: CategoryType.RESOURCE,
    color: '#FF0000',
    icon: 'test-icon',
    sortOrder: 1,
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockCourse = {
    courseId: 'course-123',
    title: 'Test Course',
    description: 'Test course description',
    publicCourseId: 'pub-123',
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockResource = {
    resourceId: 'resource-123',
    title: 'Test Resource',
    content: 'Test content',
    format: ResourceFormat.PDF,
    isActive: true,
    downloadCount: 0,
    viewCount: 0,
    categoryId: 'cat-123',
    courseId: 'course-123',
    uploadedById: 'user-123',
    createdAt: new Date(),
    updatedAt: new Date(),
  };

  const mockJwtToken = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJ1c2VyLTEyMyIsImlhdCI6MTYzNTY4OTYwMCwiZXhwIjoxNjM1NjkzMjAwfQ.test';

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [
        ConfigModule.forRoot({
          isGlobal: true,
          envFilePath: '.env.test',
        }),
        TypeOrmModule.forRoot({
          type: 'postgres',
          host: process.env.DB_HOST || 'localhost',
          port: parseInt(process.env.DB_PORT || '5432') || 5432,
          username: process.env.DB_USERNAME || 'test',
          password: process.env.DB_PASSWORD || 'test',
          database: process.env.DB_DATABASE || 'test_db',
          entities: [Resource, UserResourceInteraction, User, Course, Category, Attachment],
          synchronize: true,
          logging: false,
        }),
        JwtModule.register({
          secret: process.env.JWT_SECRET || 'test-secret',
          signOptions: { expiresIn: '1h' },
        }),
        LearnerResourcesModule,
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.setGlobalPrefix('api');

    resourceRepository = moduleFixture.get<Repository<Resource>>(getRepositoryToken(Resource));
    interactionRepository = moduleFixture.get<Repository<UserResourceInteraction>>(getRepositoryToken(UserResourceInteraction));
    userRepository = moduleFixture.get<Repository<User>>(getRepositoryToken(User));
    courseRepository = moduleFixture.get<Repository<Course>>(getRepositoryToken(Course));
    categoryRepository = moduleFixture.get<Repository<Category>>(getRepositoryToken(Category));
    attachmentRepository = moduleFixture.get<Repository<Attachment>>(getRepositoryToken(Attachment));
    attachmentsService = moduleFixture.get<AttachmentsService>(AttachmentsService);

    await app.init();
  });

  beforeEach(async () => {
    // Clear all data
    await interactionRepository.clear();
    await resourceRepository.clear();
    await courseRepository.clear();
    await categoryRepository.clear();
    await userRepository.clear();

    // Seed test data
    const user = userRepository.create(mockUser);
    await userRepository.save(user);

    const category = categoryRepository.create(mockCategory);
    await categoryRepository.save(category);

    const course = courseRepository.create(mockCourse);
    await courseRepository.save(course);

    const resource = resourceRepository.create(mockResource);
    await resourceRepository.save(resource);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /api/learner/resources', () => {
    it('should return paginated resources', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/learner/resources')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(200);

      expect(response.body).toHaveProperty('items');
      expect(response.body).toHaveProperty('total');
      expect(response.body).toHaveProperty('page');
      expect(response.body).toHaveProperty('limit');
      expect(response.body).toHaveProperty('totalPages');
      expect(Array.isArray(response.body.items)).toBe(true);
    });

    it('should apply search filter', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/learner/resources?search=Test')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(200);

      expect(response.body.items).toHaveLength(1);
      expect(response.body.items[0].title).toContain('Test');
    });

    it('should apply category filter', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/learner/resources?categoryId=cat-123')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(200);

      expect(response.body.items).toHaveLength(1);
      expect(response.body.items[0].categoryId).toBe('cat-123');
    });

    it('should return favorites only', async () => {
      // Create a favorite interaction
      const interaction = interactionRepository.create({
        userId: 'user-123',
        resourceId: 'resource-123',
        interactionType: InteractionType.FAVORITE,
        isActive: true,
      });
      await interactionRepository.save(interaction);

      const response = await request(app.getHttpServer())
        .get('/api/learner/resources/favorites')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(200);

      expect(response.body.items).toHaveLength(1);
    });

    it('should require authentication', async () => {
      await request(app.getHttpServer())
        .get('/api/learner/resources')
        .expect(401);
    });
  });

  describe('GET /api/learner/resources/:id', () => {
    it('should return a specific resource', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/learner/resources/resource-123')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(200);

      expect(response.body.resourceId).toBe('resource-123');
      expect(response.body.title).toBe('Test Resource');
    });

    it('should increment view count', async () => {
      const resource = await resourceRepository.findOne({ where: { resourceId: 'resource-123' } });
      expect(resource).not.toBeNull();
      const initialViewCount = resource!.viewCount;

      await request(app.getHttpServer())
        .get('/api/learner/resources/resource-123')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(200);

      const updatedResource = await resourceRepository.findOne({ where: { resourceId: 'resource-123' } });
      expect(updatedResource).not.toBeNull();
      expect(updatedResource!.viewCount).toBe(initialViewCount + 1);
    });

    it('should return 404 for non-existent resource', async () => {
      await request(app.getHttpServer())
        .get('/api/learner/resources/non-existent')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(404);
    });
  });

  describe('GET /api/learner/resources/formats', () => {
    it('should return all available resource formats', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/learner/resources/formats')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toContainEqual({
        key: 'PDF',
        value: 'pdf',
        label: 'PDF',
      });
    });
  });

  describe('GET /api/learner/resources/categories', () => {
    it('should return all resource categories', async () => {
      const response = await request(app.getHttpServer())
        .get('/api/learner/resources/categories')
        .expect(200);

      expect(Array.isArray(response.body)).toBe(true);
      expect(response.body).toHaveLength(1);
      expect(response.body[0].name).toBe('Test Category');
    });
  });

  describe('POST /api/learner/resources/:id/like', () => {
    it('should like a resource', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/learner/resources/resource-123/like')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(201);

      expect(response.body.message).toBe('like added successfully');
      expect(response.body.isActive).toBe(true);

      // Verify interaction was created
      const interaction = await interactionRepository.findOne({
        where: {
          userId: 'user-123',
          resourceId: 'resource-123',
          interactionType: InteractionType.LIKE,
        },
      });
      expect(interaction).not.toBeNull();
      expect(interaction!.isActive).toBe(true);
    });

    it('should toggle existing like', async () => {
      // Create initial like
      const interaction = interactionRepository.create({
        userId: 'user-123',
        resourceId: 'resource-123',
        interactionType: InteractionType.LIKE,
        isActive: true,
      });
      await interactionRepository.save(interaction);

      const response = await request(app.getHttpServer())
        .post('/api/learner/resources/resource-123/like')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(201);

      expect(response.body.message).toBe('like removed successfully');
      expect(response.body.isActive).toBe(false);
    });
  });

  describe('POST /api/learner/resources/:id/dislike', () => {
    it('should dislike a resource', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/learner/resources/resource-123/dislike')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(201);

      expect(response.body.message).toBe('dislike added successfully');
      expect(response.body.isActive).toBe(true);
    });
  });

  describe('POST /api/learner/resources/:id/favorite', () => {
    it('should favorite a resource', async () => {
      const response = await request(app.getHttpServer())
        .post('/api/learner/resources/resource-123/favorite')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(201);

      expect(response.body.message).toBe('favorite added successfully');
      expect(response.body.isActive).toBe(true);
    });
  });

  describe('POST /api/learner/resources/:id/increment-download', () => {
    it('should increment download count', async () => {
      const resource = await resourceRepository.findOne({ where: { resourceId: 'resource-123' } });
      expect(resource).not.toBeNull();
      const initialDownloadCount = resource!.downloadCount;

      await request(app.getHttpServer())
        .post('/api/learner/resources/resource-123/increment-download')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(200);

      const updatedResource = await resourceRepository.findOne({ where: { resourceId: 'resource-123' } });
      expect(updatedResource).not.toBeNull();
      expect(updatedResource!.downloadCount).toBe(initialDownloadCount + 1);
    });
  });

  describe('GET /api/learner/resources/:id/download-package', () => {
    it('should download resource package', async () => {
      // Mock the attachments service
      jest.spyOn(attachmentsService, 'getAttachments').mockResolvedValue([]);

      const response = await request(app.getHttpServer())
        .get('/api/learner/resources/resource-123/download-package')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(200);

      expect(response.headers['content-type']).toBe('application/zip');
      expect(response.headers['content-disposition']).toContain('attachment');
    });

    it('should return 404 for non-existent resource', async () => {
      await request(app.getHttpServer())
        .get('/api/learner/resources/non-existent/download-package')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(404);
    });
  });

  describe('Error handling', () => {
    it('should handle invalid UUID format', async () => {
      await request(app.getHttpServer())
        .get('/api/learner/resources/invalid-uuid')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(400);
    });

    it('should handle invalid interaction type', async () => {
      await request(app.getHttpServer())
        .post('/api/learner/resources/resource-123/invalid-type')
        .set('Authorization', `Bearer ${mockJwtToken}`)
        .expect(404);
    });
  });
});
