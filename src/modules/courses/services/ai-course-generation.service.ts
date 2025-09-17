import {
  Injectable,
  Logger,
  BadRequestException,
  InternalServerErrorException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import { CourseConversation } from '../entities/course-conversation.entity';
import { ConversationMessage } from '../entities/conversation-message.entity';
import { CourseContentSnapshot } from '../entities/course-content-snapshot.entity';
import {
  GenerateCourseContentDto,
  ModifyCourseContentDto,
  SaveCourseContentDto,
  GeneratedContent,
  ModificationType,
  DifficultyLevel,
  ContentChange,
} from '../dto/generate-course-content.dto';
import { Course } from '../entities/course.entity';
import { User } from '../../users/entities/user.entity';
import { CoursesService } from './courses.service';

interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface OpenAIResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
  usage: {
    total_tokens: number;
    prompt_tokens: number;
    completion_tokens: number;
  };
}

@Injectable()
export class AiCourseGenerationService {
  private readonly logger = new Logger(AiCourseGenerationService.name);
  private readonly openaiApiKey: string;
  private readonly openaiModel: string;
  private readonly openaiMaxTokens: number;
  private readonly openaiTemperature: number;
  private readonly requestTimeout: number;

  constructor(
    @InjectRepository(CourseConversation)
    private courseConversationRepository: Repository<CourseConversation>,
    @InjectRepository(ConversationMessage)
    private conversationMessageRepository: Repository<ConversationMessage>,
    @InjectRepository(CourseContentSnapshot)
    private courseContentSnapshotRepository: Repository<CourseContentSnapshot>,
    @InjectRepository(Course)
    private courseRepository: Repository<Course>,
    private readonly configService: ConfigService,
    private readonly coursesService: CoursesService,
  ) {
    this.openaiApiKey = this.configService.get<string>('OPENAI_API_KEY') || '';
    this.openaiModel = this.configService.get<string>('OPENAI_MODEL', 'gpt-4');
    this.openaiMaxTokens = Number(
      this.configService.get<number>('OPENAI_MAX_TOKENS', 4000),
    );
    this.openaiTemperature = Number(
      this.configService.get<number>('OPENAI_TEMPERATURE', 0.7),
    );
    this.requestTimeout = Number(
      this.configService.get<number>('AI_REQUEST_TIMEOUT_MS', 60000),
    );

    if (!this.openaiApiKey) {
      this.logger.error('OPENAI_API_KEY is not configured');
    } else {
      this.logger.log(
        `OpenAI Configuration - Model: ${this.openaiModel}, Max Tokens: ${this.openaiMaxTokens}, Temperature: ${this.openaiTemperature}, Timeout: ${this.requestTimeout}ms`,
      );
    }
  }

  async generateCourseContent(
    dto: GenerateCourseContentDto,
    userId: string,
    user?: any,
  ): Promise<{
    generatedContent: GeneratedContent;
    conversationId: string;
    message: string;
  }> {
    try {
      this.logger.log(`Generating course content for course: ${dto.courseId}`);

      // Validate course exists and user has access
      const course = await this.validateCourseAccess(
        dto.courseId,
        userId,
        user,
      );

      // 2. Check if course has a manifest, create empty one if needed
      let manifest = course.manifest;
      if (!manifest) {
        this.logger.log(
          `Creating empty manifest for new course: ${dto.courseId}`,
        );
        manifest = {
          title: course.title || 'Untitled Course',
          modules: [],
        };

        // Save the empty manifest to database
        await this.coursesService.updateCourseManifest(dto.courseId, manifest);
      }

      // 3. Create or get conversation
      const conversationId = uuidv4();
      const conversation = await this.createConversation(
        dto.courseId,
        userId,
        conversationId,
      );

      // 4. Build course context for AI processing
      const courseContext = this.buildCourseContextFromManifest(
        manifest,
        course,
      );

      // 5. Build the generation prompt with course context
      const prompt = this.buildGenerationPrompt(dto, courseContext);

      // 6. Call OpenAI API
      const response = await this.callOpenAI(prompt);

      // 7. Parse and validate the response
      const generatedContent = this.parseCourseContentResponse(response);

      // Save conversation message
      await this.saveConversationMessage(
        conversationId,
        'user',
        dto.userPrompt,
      );
      await this.saveConversationMessage(
        conversationId,
        'assistant',
        response.choices[0].message.content,
        generatedContent,
      );

      // Save content snapshot
      await this.saveContentSnapshot(
        dto.courseId,
        conversationId,
        generatedContent,
      );

      // 10. Log usage for monitoring
      this.logUsage(dto, userId, response.usage);

      this.logger.log(
        `Successfully generated course content for conversation: ${conversationId}`,
      );

      return {
        generatedContent,
        conversationId,
        message:
          'Course content generated successfully! You can now modify it or save it to your course.',
      };
    } catch (error) {
      this.logger.error(
        `Failed to generate course content: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to generate course content. Please try again later.',
      );
    }
  }

  async modifyCourseContent(
    dto: ModifyCourseContentDto,
    userId: string,
  ): Promise<{
    modifiedContent: GeneratedContent;
    changes: ContentChange[];
    message: string;
  }> {
    try {
      this.logger.log(
        `Modifying course content for conversation: ${dto.conversationId}`,
      );

      // Validate conversation exists and user has access
      const conversation = await this.validateConversationAccess(
        dto.conversationId,
        userId,
      );

      // Get course and manifest
      const course = await this.coursesService.getCourseById(dto.courseId);
      if (!course) {
        throw new NotFoundException('Course not found');
      }

      // Ensure course has a manifest
      let manifest = course.manifest;
      if (!manifest) {
        this.logger.log(
          `Creating empty manifest for course during modification: ${dto.courseId}`,
        );
        manifest = {
          title: course.title || 'Untitled Course',
          modules: [],
        };
        await this.coursesService.updateCourseManifest(dto.courseId, manifest);
      }

      // Get conversation history
      const messages = await this.getConversationMessages(dto.conversationId);

      // Build course context
      const courseContext = this.buildCourseContextFromManifest(
        manifest,
        course,
      );

      // Build the modification prompt with course context
      const prompt = this.buildModificationPrompt(dto, messages, courseContext);

      // Call OpenAI API
      const response = await this.callOpenAI(prompt);

      // Parse and validate the response
      const modifiedContent = this.parseCourseContentResponse(response);
      const changes = this.analyzeChanges(
        dto.currentContent,
        modifiedContent,
        dto.modificationType,
      );

      // Save conversation message
      await this.saveConversationMessage(
        dto.conversationId,
        'user',
        dto.userPrompt,
      );
      await this.saveConversationMessage(
        dto.conversationId,
        'assistant',
        response.choices[0].message.content,
        modifiedContent,
      );

      // Save content snapshot
      await this.saveContentSnapshot(
        dto.courseId,
        dto.conversationId,
        modifiedContent,
      );

      this.logger.log(
        `Successfully modified course content for conversation: ${dto.conversationId}`,
      );

      return {
        modifiedContent,
        changes,
        message: `Course content modified successfully! ${changes.length} changes were made.`,
      };
    } catch (error) {
      this.logger.error(
        `Failed to modify course content: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to modify course content. Please try again later.',
      );
    }
  }

  async getConversation(
    conversationId: string,
    userId: string,
  ): Promise<{
    conversationId: string;
    courseId: string;
    messages: any[];
    currentContent: GeneratedContent;
  }> {
    try {
      // Validate conversation exists and user has access
      const conversation = await this.validateConversationAccess(
        conversationId,
        userId,
      );

      // Get conversation messages
      const messages = await this.getConversationMessages(conversationId);

      // Get latest content snapshot
      const latestSnapshot = await this.courseContentSnapshotRepository.findOne(
        {
          where: { conversationId },
          order: { createdAt: 'DESC' },
        },
      );

      const currentContent = latestSnapshot?.content || {
        outline: [],
        learningObjectives: [],
        prerequisites: [],
        estimatedDuration: '',
        difficultyLevel: DifficultyLevel.BEGINNER,
      };

      return {
        conversationId,
        courseId: conversation.courseId,
        messages,
        currentContent,
      };
    } catch (error) {
      this.logger.error(
        `Failed to get conversation: ${error.message}`,
        error.stack,
      );

      if (error instanceof NotFoundException) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to retrieve conversation.',
      );
    }
  }

  async getUserCourseConversations(
    courseId: string,
    userId: string,
    user?: any,
  ): Promise<{
    courseId: string;
    conversations: Array<{
      conversationId: string;
      isActive: boolean;
      createdAt: string;
      updatedAt: string;
      messageCount: number;
      lastMessage?: {
        role: string;
        content: string;
        timestamp: string;
      };
      messages: any[];
    }>;
    totalConversations: number;
  }> {
    try {
      this.logger.log(
        `Getting all conversations for user ${userId} in course ${courseId}`,
      );

      // Validate course exists and user has access (read-only for conversations)
      await this.validateCourseAccess(courseId, userId, user, false);

      // Get all conversations for this user and course
      const conversations = await this.courseConversationRepository.find({
        where: {
          courseId,
          userId,
        },
        order: { updatedAt: 'DESC' },
      });

      // Get messages for each conversation
      const conversationsWithMessages = await Promise.all(
        conversations.map(async (conversation) => {
          const messages = await this.getConversationMessages(
            conversation.conversationId,
          );

          // Get the last message for preview
          const lastMessage =
            messages.length > 0 ? messages[messages.length - 1] : undefined;

          return {
            conversationId: conversation.conversationId,
            isActive: conversation.isActive,
            createdAt: conversation.createdAt.toISOString(),
            updatedAt: conversation.updatedAt.toISOString(),
            messageCount: messages.length,
            lastMessage,
            messages,
          };
        }),
      );

      return {
        courseId,
        conversations: conversationsWithMessages,
        totalConversations: conversations.length,
      };
    } catch (error) {
      this.logger.error(
        `Failed to get user course conversations: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to retrieve conversations.',
      );
    }
  }

  async saveCourseContent(
    courseId: string,
    dto: SaveCourseContentDto,
    userId: string,
    user?: any,
  ): Promise<{
    courseId: string;
    message: string;
    savedAt: string;
  }> {
    try {
      this.logger.log(`Saving course content for course: ${courseId}`);

      // Validate course exists and user has access
      const course = await this.validateCourseAccess(courseId, userId, user);

      // Validate conversation exists
      await this.validateConversationAccess(dto.conversationId, userId);

      // Update course with generated content
      await this.updateCourseWithContent(courseId, dto.content);

      // Mark content snapshot as final
      await this.courseContentSnapshotRepository.update(
        { conversationId: dto.conversationId },
        { isFinal: true },
      );

      // Deactivate conversation
      await this.courseConversationRepository.update(
        { conversationId: dto.conversationId },
        { isActive: false },
      );

      this.logger.log(
        `Successfully saved course content for course: ${courseId}`,
      );

      return {
        courseId,
        message: 'Course content saved successfully!',
        savedAt: new Date().toISOString(),
      };
    } catch (error) {
      this.logger.error(
        `Failed to save course content: ${error.message}`,
        error.stack,
      );

      if (
        error instanceof BadRequestException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }

      throw new InternalServerErrorException('Failed to save course content.');
    }
  }

  private async validateCourseAccess(
    courseId: string,
    userId: string,
    user?: any,
    requireModifyPermission: boolean = true,
  ): Promise<Course> {
    const course = await this.courseRepository.findOne({
      where: { courseId },
      relations: ['instructor'],
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // If user is not provided (not authenticated), deny access
    if (!user) {
      throw new BadRequestException('Authentication required');
    }

    // Check if user is admin or superadmin (they have access to everything)
    const isAdmin =
      user?.roles?.includes('admin') ||
      user?.roles?.includes('Admin') ||
      user?.roles?.includes('editor') ||
      user?.roles?.includes('Editor');

    const isSuperadmin = user?.roles?.some((role: any) => {
      if (typeof role === 'string') {
        return role === 'superadmin' || role === 'Superadmin';
      } else if (role && typeof role === 'object' && 'name' in role) {
        return role.name === 'superadmin' || role.name === 'Superadmin';
      }
      return false;
    });

    // Superadmin and admin always have access
    if (isSuperadmin || isAdmin) {
      return course;
    }

    // Check if course has an instructor assigned
    if (!course.instructor) {
      // If no instructor is assigned and user has appropriate role, allow access
      if (!requireModifyPermission) {
        return course; // Allow read access for conversations
      }
      this.logger.warn(
        `Course ${courseId} has no instructor assigned. Allowing access for user ${userId}`,
      );
      return course;
    }

    // If instructor is assigned, check if it's the same user
    if (course.instructor.userId === userId) {
      return course; // Course instructor always has access
    }

    // For read-only operations (like getting conversations), be more permissive
    if (!requireModifyPermission) {
      // Allow users with editor role or if they are enrolled in the course
      // For now, we'll allow access - you might want to add enrollment check here
      return course;
    }

    // For modify operations, require instructor, admin, or superadmin
    throw new BadRequestException(
      'You do not have permission to modify this course',
    );
  }

  private async validateConversationAccess(
    conversationId: string,
    userId: string,
  ): Promise<CourseConversation> {
    const conversation = await this.courseConversationRepository.findOne({
      where: { conversationId, isActive: true },
    });

    if (!conversation) {
      throw new NotFoundException('Conversation not found or inactive');
    }

    if (conversation.userId !== userId) {
      throw new BadRequestException(
        'You do not have permission to access this conversation',
      );
    }

    return conversation;
  }

  private async createConversation(
    courseId: string,
    userId: string,
    conversationId: string,
  ): Promise<CourseConversation> {
    const conversation = this.courseConversationRepository.create({
      courseId,
      userId,
      conversationId,
      isActive: true,
    });

    return await this.courseConversationRepository.save(conversation);
  }

  private async saveConversationMessage(
    conversationId: string,
    role: 'user' | 'assistant',
    content: string,
    contentSnapshot?: any,
  ): Promise<ConversationMessage> {
    const message = this.conversationMessageRepository.create({
      conversationId,
      role,
      content,
      contentSnapshot,
    });

    return await this.conversationMessageRepository.save(message);
  }

  private async getConversationMessages(
    conversationId: string,
  ): Promise<any[]> {
    const messages = await this.conversationMessageRepository.find({
      where: { conversationId },
      order: { timestamp: 'ASC' },
    });

    return messages.map((msg) => ({
      role: msg.role,
      content: msg.content,
      timestamp: msg.timestamp.toISOString(),
      contentSnapshot: msg.contentSnapshot,
    }));
  }

  private async saveContentSnapshot(
    courseId: string,
    conversationId: string,
    content: GeneratedContent,
  ): Promise<CourseContentSnapshot> {
    const snapshot = this.courseContentSnapshotRepository.create({
      courseId,
      conversationId,
      content,
      isFinal: false,
    });

    return await this.courseContentSnapshotRepository.save(snapshot);
  }

  private async updateCourseWithContent(
    courseId: string,
    content: GeneratedContent,
  ): Promise<void> {
    // Update course with generated content
    // This could include updating the manifest, description, or other fields
    await this.courseRepository.update(courseId, {
      description: `Generated course with ${content.outline.length} sections. ${content.estimatedDuration} duration.`,
      level: content.difficultyLevel,
      // You might want to store the full content in a separate field or the manifest
    });
  }

  private buildGenerationPrompt(
    dto: GenerateCourseContentDto,
    courseContext: any,
  ): string {
    return `You are an expert course designer and instructional designer. Create a comprehensive course outline and content structure for the following course:

Course Title: ${courseContext.title}
Course Description: ${courseContext.description}
User Requirements: ${dto.userPrompt}

${courseContext.context}

Please generate a complete course structure including:

1. Course Outline with sections and topics
2. Learning Objectives
3. Prerequisites
4. Estimated Duration
5. Difficulty Level (beginner, intermediate, or advanced)

Requirements:
- Make the content engaging and educational
- Ensure logical progression of topics
- Include practical examples and hands-on activities
- Consider different learning styles
- Make objectives clear and measurable
- Estimate realistic duration for each section
- Build upon the existing course structure provided above

Format your response as a valid JSON object with the following structure:
{
  "outline": [
    {
      "section": "Section title",
      "topics": ["Topic 1", "Topic 2", "Topic 3"],
      "description": "Brief description of what this section covers"
    }
  ],
  "learningObjectives": [
    "Objective 1",
    "Objective 2",
    "Objective 3"
  ],
  "prerequisites": [
    "Prerequisite 1",
    "Prerequisite 2"
  ],
  "estimatedDuration": "X hours",
  "difficultyLevel": "beginner|intermediate|advanced"
}

Ensure the response is valid JSON and provides a comprehensive course structure.`;
  }

  private buildCourseContextFromManifest(manifest: any, course: any): any {
    const courseContext = this.buildCourseContext(manifest);

    return {
      title: course.title || 'Untitled Course',
      description: course.description || '',
      context: courseContext,
    };
  }

  private buildCourseContext(manifest: any): string {
    if (!manifest || !manifest.modules || manifest.modules.length === 0) {
      return 'No existing course structure found. This is a new course - create a comprehensive structure from scratch.';
    }

    let context = 'Existing Course Structure:\n\n';

    manifest.modules.forEach((module: any, moduleIndex: number) => {
      context += `Module ${moduleIndex + 1}: ${module.title}\n`;
      if (module.description) {
        context += `Description: ${module.description}\n`;
      }

      if (module.lessons && module.lessons.length > 0) {
        context += 'Lessons:\n';
        module.lessons.forEach((lesson: any, lessonIndex: number) => {
          context += `  ${lessonIndex + 1}. ${lesson.title}\n`;
          if (lesson.description) {
            context += `     Description: ${lesson.description}\n`;
          }

          if (lesson.files && lesson.files.length > 0) {
            context += '     Files:\n';
            lesson.files.forEach((file: any) => {
              context += `       - ${file.title} (${file.type})\n`;
            });
          }
        });
      }
      context += '\n';
    });

    return context;
  }

  private buildModificationPrompt(
    dto: ModifyCourseContentDto,
    messages: any[],
    courseContext: any,
  ): string {
    const conversationHistory = messages
      .slice(-6) // Keep last 6 messages for context
      .map((msg) => `${msg.role}: ${msg.content}`)
      .join('\n');

    return `You are an expert course designer. Based on the conversation history, current course content, and existing course structure, please modify the course according to the user's request.

Course Context:
${courseContext.context}

Conversation History:
${conversationHistory}

Current Course Content:
${JSON.stringify(dto.currentContent, null, 2)}

User Request: ${dto.userPrompt}
Modification Type: ${dto.modificationType}

Please modify the course content according to the user's request while maintaining consistency and quality. Ensure the modifications are logical and improve the course structure. Consider the existing course structure when making modifications.

Format your response as a valid JSON object with the same structure as the current content:
{
  "outline": [...],
  "learningObjectives": [...],
  "prerequisites": [...],
  "estimatedDuration": "...",
  "difficultyLevel": "..."
}

Ensure the response is valid JSON and the modifications are appropriate for the requested change.`;
  }

  private async callOpenAI(prompt: string): Promise<OpenAIResponse> {
    const messages: OpenAIMessage[] = [
      {
        role: 'system',
        content:
          'You are an expert educational content creator and course designer. Always respond with valid JSON format as requested. Focus on creating engaging, well-structured educational content.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ];

    const requestBody = {
      model: this.openaiModel,
      messages,
      max_tokens: parseInt(this.openaiMaxTokens.toString()),
      temperature: parseFloat(this.openaiTemperature.toString()),
    };

    this.logger.log(
      `OpenAI API Request - Model: ${requestBody.model}, Max Tokens: ${requestBody.max_tokens}, Temperature: ${requestBody.temperature}`,
    );

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.requestTimeout);

    try {
      const response = await fetch(
        'https://api.openai.com/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.openaiApiKey}`,
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        },
      );

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        this.logger.error(
          `OpenAI API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`,
        );

        if (response.status === 429) {
          throw new BadRequestException(
            'Rate limit exceeded. Please try again later.',
          );
        }

        if (response.status === 401) {
          throw new InternalServerErrorException(
            'OpenAI API authentication failed',
          );
        }

        throw new InternalServerErrorException('OpenAI API request failed');
      }

      const data: OpenAIResponse = await response.json();
      return data;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error.name === 'AbortError') {
        throw new InternalServerErrorException('Request timed out');
      }

      throw error;
    }
  }

  private parseCourseContentResponse(
    response: OpenAIResponse,
  ): GeneratedContent {
    try {
      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No content in OpenAI response');
      }

      // Parse JSON response
      let parsedContent;
      try {
        parsedContent = JSON.parse(content);
      } catch (parseError) {
        this.logger.error(
          'Failed to parse OpenAI response as JSON',
          parseError,
        );
        throw new Error('Invalid JSON response from OpenAI');
      }

      // Validate required fields
      const requiredFields = [
        'outline',
        'learningObjectives',
        'prerequisites',
        'estimatedDuration',
        'difficultyLevel',
      ];
      for (const field of requiredFields) {
        if (!parsedContent[field]) {
          throw new Error(`Missing required field: ${field}`);
        }
      }

      // Validate outline structure
      if (!Array.isArray(parsedContent.outline)) {
        throw new Error('Outline must be an array');
      }

      for (const section of parsedContent.outline) {
        if (
          !section.section ||
          !Array.isArray(section.topics) ||
          !section.description
        ) {
          throw new Error('Invalid outline section structure');
        }
      }

      return {
        outline: parsedContent.outline,
        learningObjectives: parsedContent.learningObjectives,
        prerequisites: parsedContent.prerequisites,
        estimatedDuration: parsedContent.estimatedDuration,
        difficultyLevel: parsedContent.difficultyLevel,
      };
    } catch (error) {
      this.logger.error('Failed to parse OpenAI response', error);
      throw new InternalServerErrorException('Failed to process AI response');
    }
  }

  private analyzeChanges(
    currentContent: GeneratedContent,
    modifiedContent: GeneratedContent,
    modificationType: ModificationType,
  ): ContentChange[] {
    const changes: ContentChange[] = [];

    // Analyze outline changes
    if (currentContent.outline.length !== modifiedContent.outline.length) {
      changes.push({
        type: modificationType,
        description: `Changed number of sections from ${currentContent.outline.length} to ${modifiedContent.outline.length}`,
      });
    }

    // Analyze difficulty level changes
    if (currentContent.difficultyLevel !== modifiedContent.difficultyLevel) {
      changes.push({
        type: ModificationType.CHANGE_DIFFICULTY,
        description: `Changed difficulty level from ${currentContent.difficultyLevel} to ${modifiedContent.difficultyLevel}`,
      });
    }

    // Analyze learning objectives changes
    if (
      currentContent.learningObjectives.length !==
      modifiedContent.learningObjectives.length
    ) {
      changes.push({
        type: ModificationType.UPDATE_OBJECTIVES,
        description: `Updated learning objectives (${currentContent.learningObjectives.length} → ${modifiedContent.learningObjectives.length})`,
      });
    }

    // Analyze duration changes
    if (
      currentContent.estimatedDuration !== modifiedContent.estimatedDuration
    ) {
      changes.push({
        type: modificationType,
        description: `Updated estimated duration from ${currentContent.estimatedDuration} to ${modifiedContent.estimatedDuration}`,
      });
    }

    return changes;
  }

  private logUsage(
    dto: GenerateCourseContentDto,
    userId: string,
    usage: any,
  ): void {
    this.logger.log(
      `AI Course Generation Usage - User: ${userId}, Course: ${dto.courseId}, Tokens: ${usage.total_tokens}`,
    );

    // Here you could implement more detailed usage tracking
    // - Store in database for analytics
    // - Send to monitoring service
    // - Track costs per user/organization
  }
}
