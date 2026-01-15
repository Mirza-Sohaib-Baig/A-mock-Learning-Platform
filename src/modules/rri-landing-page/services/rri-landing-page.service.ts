import {
  Injectable,
  InternalServerErrorException,
  Logger,
  BadRequestException,
  UnauthorizedException,
  NotFoundException,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, MoreThan } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { readFile } from 'fs/promises';
import { join } from 'path';
import * as nodemailer from 'nodemailer';
import { Response } from 'express';
import { RQResilienceAssessment } from '../../rq-resilience/entities/rq-resilience-assessment.entity';
import { RQAssessmentSection } from '../../rq-resilience/entities/rq-assessment-section.entity';
import { RQAssessmentQuestion } from '../../rq-resilience/entities/rq-assessment-question.entity';
import { RQExternalAssessmentResponse } from '../../rq-resilience/entities/rq-external-assessment-response.entity';
import { RQExternalAssessmentAnswer } from '../../rq-resilience/entities/rq-external-assessment-answer.entity';
import { RQAssessmentStatus } from '../../rq-resilience/enums/assessment-status.enum';
import { RQResponseStatus } from '../../rq-resilience/enums/response-status.enum';
import { RQQuestionType } from '../../rq-resilience/enums/question-type.enum';
import { LandingPageAssessmentDto } from '../dto/landing-page-assessment.dto';
import { EmailAccessCode } from '../entities/email-access-code.entity';
import { AssessmentQuestionsResponseDto } from '../dto/assessment-questions.dto';
import { SubmitAnswerDto } from '../../rq-resilience/dto/submit-answer.dto';

@Injectable()
export class RriLandingPageService {
  private readonly logger = new Logger(RriLandingPageService.name);
  private emailTransporter: nodemailer.Transporter | null = null;

  constructor(
    @InjectRepository(RQResilienceAssessment)
    private readonly assessmentRepository: Repository<RQResilienceAssessment>,
    @InjectRepository(RQAssessmentSection)
    private readonly sectionRepository: Repository<RQAssessmentSection>,
    @InjectRepository(RQAssessmentQuestion)
    private readonly questionRepository: Repository<RQAssessmentQuestion>,
    @InjectRepository(EmailAccessCode)
    private readonly emailAccessCodeRepository: Repository<EmailAccessCode>,
    @InjectRepository(RQExternalAssessmentResponse)
    private readonly externalResponseRepository: Repository<RQExternalAssessmentResponse>,
    @InjectRepository(RQExternalAssessmentAnswer)
    private readonly externalAnswerRepository: Repository<RQExternalAssessmentAnswer>,
    private readonly configService: ConfigService,
    private readonly jwtService: JwtService,
  ) {
    this.initializeEmailTransporter();
  }

  private initializeEmailTransporter() {
    try {
      // Get email configuration from environment variables
      const email = this.configService.get<string>('RRI_EMAIL_ADDRESS') || 'muhammad.shahwaiz@shispare.com';
      const password = this.configService.get<string>('RRI_EMAIL_PASSWORD') || 'esyk ljme hydu slgy';
      const smtpHost = this.configService.get<string>('RRI_SMTP_HOST') || 'smtp.gmail.com';
      const smtpPort = this.configService.get<number>('RRI_SMTP_PORT') || 587;

      this.logger.log(`Initializing email transporter for RRI Landing Page API`);
      this.logger.log(`SMTP Host: ${smtpHost}, Port: ${smtpPort}, Email: ${email}`);

      // Create transporter with Gmail SMTP settings
      // Works with Gmail, Outlook, and other email providers
      this.emailTransporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: false, // true for 465, false for other ports
        auth: {
          user: email,
          pass: password,
        },
        tls: {
          // Do not fail on invalid certs
          rejectUnauthorized: false,
        },
      });

      this.logger.log('Email transporter initialized successfully for RRI Landing Page API');
    } catch (error) {
      this.logger.error(`Failed to initialize email transporter: ${error.message}`, error.stack);
    }
  }

  async getActiveAssessments(): Promise<LandingPageAssessmentDto[]> {
    try {
      const assessments = await this.assessmentRepository.find({
        where: {
          activeOnWebsite: 1,
          isActive: true,
          status: RQAssessmentStatus.PUBLISHED,
        },
        select: [
          'assessmentId',
          'title',
          'description',
          'instructions',
          'overview',
          'status',
          'publishedAt',
          'createdAt',
          'updatedAt',
        ],
        order: {
          publishedAt: 'DESC',
          createdAt: 'DESC',
        },
      });

      return assessments.map((assessment) => ({
        assessmentId: assessment.assessmentId,
        title: assessment.title,
        description: assessment.description,
        instructions: assessment.instructions,
        overview: assessment.overview,
        status: assessment.status,
        publishedAt: assessment.publishedAt,
        createdAt: assessment.createdAt,
        updatedAt: assessment.updatedAt,
      }));
    } catch (error) {
      this.logger.error(
        `Failed to get active assessments for landing page: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to retrieve active assessments',
      );
    }
  }

  async requestAccessCode(
    email: string,
    assessmentId?: string,
  ): Promise<void> {
    try {
      // Rate limiting: Check if there's a recent request for this email (within last 1 minute)
      const oneMinuteAgo = new Date(Date.now() - 60 * 1000);
      const recentRequest = await this.emailAccessCodeRepository.findOne({
        where: {
          email,
          createdAt: MoreThan(oneMinuteAgo),
        },
        order: {
          createdAt: 'DESC',
        },
      });

      if (recentRequest) {
        throw new HttpException(
          'Please wait before requesting another code. You can request a new code after 1 minute.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      // Validate assessment if provided
      if (assessmentId) {
        const assessment = await this.assessmentRepository.findOne({
          where: {
            assessmentId,
            activeOnWebsite: 1,
            isActive: true,
            status: RQAssessmentStatus.PUBLISHED,
          },
        });

        if (!assessment) {
          throw new NotFoundException('Assessment not found or not available');
        }
      }

      // Generate 6-digit random code
      const code = Math.floor(100000 + Math.random() * 900000).toString();

      // Get expiry time from env (default 2 minutes)
      const expiryMinutes =
        parseInt(
          this.configService.get<string>('EMAIL_ACCESS_CODE_EXPIRY_MINUTES') ||
            '2',
          10,
        ) || 2;
      const expiresAt = new Date(Date.now() + expiryMinutes * 60 * 1000);

      // Save code to database
      const accessCode = this.emailAccessCodeRepository.create({
        email,
        code,
        assessmentId: assessmentId || null,
        expiresAt,
        isUsed: false,
      });

      await this.emailAccessCodeRepository.save(accessCode);

      // Send email with code
      await this.sendAccessCodeEmail(email, code);

      this.logger.log(`Access code generated and sent to ${email}`);
    } catch (error) {
      if (
        error instanceof HttpException ||
        error instanceof NotFoundException
      ) {
        throw error;
      }
      this.logger.error(
        `Failed to request access code for ${email}: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to send access code. Please try again later.',
      );
    }
  }

  async verifyAccessCode(
    email: string,
    code: string,
    assessmentId?: string,
  ): Promise<{
    accessToken: string;
    responseId: string;
    assessmentId: string | null;
    title: string | null;
    description: string | null;
    redirectUrl: string;
    sections: Array<{
      sectionId: string;
      title: string;
      description: string | null;
      order: number;
      isRequired: boolean;
    }>;
  }> {
    try {
      // Find the access code
      const accessCode = await this.emailAccessCodeRepository.findOne({
        where: {
          email,
          code,
          isUsed: false,
        },
        order: {
          createdAt: 'DESC',
        },
      });

      if (!accessCode) {
        throw new UnauthorizedException('Invalid or expired access code');
      }

      // Check if code is expired
      if (new Date() > accessCode.expiresAt) {
        throw new UnauthorizedException('Access code has expired');
      }

      // Check if code is already used
      if (accessCode.isUsed) {
        throw new UnauthorizedException('Access code has already been used');
      }

      // Validate assessment ID if provided
      if (assessmentId && accessCode.assessmentId !== assessmentId) {
        throw new BadRequestException(
          'Access code does not match the requested assessment',
        );
      }

      // Mark code as used
      accessCode.isUsed = true;
      accessCode.usedAt = new Date();
      await this.emailAccessCodeRepository.save(accessCode);

      // Generate JWT token
      const payload = {
        email,
        assessmentId: accessCode.assessmentId || assessmentId || null,
        type: 'access_code_verification',
      };

      const accessToken = this.jwtService.sign(payload, {
        expiresIn: '24h', // Token valid for 24 hours
      });

      // Generate redirect URL
      const finalAssessmentId = accessCode.assessmentId || assessmentId || null;
      const redirectUrl = finalAssessmentId
        ? `/assessment/${finalAssessmentId}`
        : '/assessment';

      // Fetch assessment details and sections if assessmentId exists
      let title: string | null = null;
      let description: string | null = null;
      let sections: Array<{
        sectionId: string;
        title: string;
        description: string | null;
        order: number;
        isRequired: boolean;
      }> = [];

      if (finalAssessmentId) {
        const assessment = await this.assessmentRepository.findOne({
          where: {
            assessmentId: finalAssessmentId,
          },
          select: ['title', 'description'],
        });

        if (assessment) {
          title = assessment.title;
          description = assessment.description;
        }

        // Fetch sections ordered by order field (ASC: 1, 2, 3...)
        const assessmentSections = await this.sectionRepository.find({
          where: {
            assessmentId: finalAssessmentId,
          },
          select: ['sectionId', 'title', 'description', 'order', 'isRequired'],
          order: {
            order: 'ASC',
          },
        });

        sections = assessmentSections.map((section) => ({
          sectionId: section.sectionId,
          title: section.title,
          description: section.description,
          order: section.order,
          isRequired: section.isRequired,
        }));
      }

      // Create external assessment response record
      let externalResponse: RQExternalAssessmentResponse | null = null;
      if (finalAssessmentId) {
        // Check if response already exists for this email access code
        const existingResponse = await this.externalResponseRepository.findOne({
          where: {
            assessmentId: finalAssessmentId,
            externalUserId: accessCode.id,
            status: RQResponseStatus.IN_PROGRESS,
          },
        });

        if (existingResponse) {
          externalResponse = existingResponse;
        } else {
          // Create new response
          externalResponse = this.externalResponseRepository.create({
            assessmentId: finalAssessmentId,
            externalUserId: accessCode.id,
            status: RQResponseStatus.IN_PROGRESS,
          });
          externalResponse = await this.externalResponseRepository.save(
            externalResponse,
          );
        }
      } else {
        // If no assessmentId, we still need to create a response_id
        // But since assessmentId is required in the table, we'll throw an error or handle it differently
        // For now, we'll create a placeholder response_id
        this.logger.warn(
          `No assessmentId provided for access code verification. Cannot create external response.`,
        );
      }

      this.logger.log(`Access code verified successfully for ${email}`);

      return {
        accessToken,
        responseId: externalResponse?.responseId || '',
        assessmentId: finalAssessmentId,
        title,
        description,
        redirectUrl,
        sections,
      };
    } catch (error) {
      if (
        error instanceof UnauthorizedException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      this.logger.error(
        `Failed to verify access code for ${email}: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to verify access code. Please try again.',
      );
    }
  }

  private async sendAccessCodeEmail(email: string, code: string): Promise<void> {
    try {
      if (!this.emailTransporter) {
        // Try to reinitialize if transporter is null
        this.initializeEmailTransporter();
        if (!this.emailTransporter) {
          throw new Error('Email transporter not initialized');
        }
      }

      // Read email template
      const templatePath = join(
        process.cwd(),
        'src',
        'modules',
        'rri-landing-page',
        'templates',
        'access-code-email.html',
      );

      let htmlContent = await readFile(templatePath, 'utf-8');

      // Prepare images as attachments with CID for proper email display
      const imagesPath = join(
        process.cwd(),
        'src',
        'modules',
        'rri-landing-page',
        'templates',
      );

      const attachments: Array<{
        filename: string;
        path?: string;
        cid: string;
        contentType?: string;
      }> = [];

      // Read and prepare Stellar Logo as attachment
      let logoCid = 'stellar-logo';
      try {
        const logoPath = join(imagesPath, 'Stellar Logo.svg');
        attachments.push({
          filename: 'Stellar Logo.svg',
          path: logoPath,
          cid: logoCid,
          contentType: 'image/svg+xml',
        });
        // Replace all variations of the logo path with CID
        htmlContent = htmlContent.replace(
          /src="\.\.\/templates\/Stellar Logo\.svg"/g,
          `src="cid:${logoCid}"`,
        );
        htmlContent = htmlContent.replace(
          /src='\.\.\/templates\/Stellar Logo\.svg'/g,
          `src="cid:${logoCid}"`,
        );
        this.logger.log('Stellar Logo prepared as CID attachment');
      } catch (error) {
        this.logger.warn(`Logo image not found or error reading: ${error.message}`);
      }

      // Read and prepare Container SVG as attachment
      let containerCid = 'container-image';
      try {
        const containerPath = join(imagesPath, 'Container.svg');
        attachments.push({
          filename: 'Container.svg',
          path: containerPath,
          cid: containerCid,
          contentType: 'image/svg+xml',
        });
        // Replace all variations of the container path with CID
        htmlContent = htmlContent.replace(
          /src="\.\.\/templates\/container\.svg"/g,
          `src="cid:${containerCid}"`,
        );
        htmlContent = htmlContent.replace(
          /src='\.\.\/templates\/container\.svg'/g,
          `src="cid:${containerCid}"`,
        );
        htmlContent = htmlContent.replace(
          /src="\.\.\/templates\/Container\.svg"/g,
          `src="cid:${containerCid}"`,
        );
        htmlContent = htmlContent.replace(
          /src='\.\.\/templates\/Container\.svg'/g,
          `src="cid:${containerCid}"`,
        );
        this.logger.log('Container image prepared as CID attachment');
      } catch (error) {
        this.logger.warn(`Container image not found or error reading: ${error.message}`);
      }

      // Replace email placeholder
      htmlContent = htmlContent.replace(/\{\{email\}\}/g, email);

      // Break code into 6 individual digits and replace code1-code6 placeholders
      const codeDigits = code.split(''); // Split code string into array of characters
      if (codeDigits.length === 6) {
        htmlContent = htmlContent.replace(/\{\{code1\}\}/g, codeDigits[0] || '');
        htmlContent = htmlContent.replace(/\{\{code2\}\}/g, codeDigits[1] || '');
        htmlContent = htmlContent.replace(/\{\{code3\}\}/g, codeDigits[2] || '');
        htmlContent = htmlContent.replace(/\{\{code4\}\}/g, codeDigits[3] || '');
        htmlContent = htmlContent.replace(/\{\{code5\}\}/g, codeDigits[4] || '');
        htmlContent = htmlContent.replace(/\{\{code6\}\}/g, codeDigits[5] || '');
      } else {
        // Fallback: if code is not 6 digits, use first 6 characters or pad with zeros
        const paddedCode = code.padEnd(6, '0').substring(0, 6);
        const paddedDigits = paddedCode.split('');
        htmlContent = htmlContent.replace(/\{\{code1\}\}/g, paddedDigits[0] || '');
        htmlContent = htmlContent.replace(/\{\{code2\}\}/g, paddedDigits[1] || '');
        htmlContent = htmlContent.replace(/\{\{code3\}\}/g, paddedDigits[2] || '');
        htmlContent = htmlContent.replace(/\{\{code4\}\}/g, paddedDigits[3] || '');
        htmlContent = htmlContent.replace(/\{\{code5\}\}/g, paddedDigits[4] || '');
        htmlContent = htmlContent.replace(/\{\{code6\}\}/g, paddedDigits[5] || '');
      }

      // Get email configuration
      const fromEmail = this.configService.get<string>('RRI_EMAIL_ADDRESS') || 'muhammad.shahwaiz@shispare.com';
      const subject = 'Your RRI Assessment Access Code';

      // Send email using nodemailer with attachments (CID)
      const mailOptions = {
        from: `"Stellar LMS" <${fromEmail}>`,
        to: email,
        subject: subject,
        html: htmlContent,
        attachments: attachments.length > 0 ? attachments : undefined,
      };

      this.logger.log(`Sending access code email to ${email} via nodemailer`);
      
      const info = await this.emailTransporter.sendMail(mailOptions);

      this.logger.log(`Access code email sent successfully to ${email}`);
      this.logger.log(`Message ID: ${info.messageId}`);
    } catch (error) {
      this.logger.error(
        `Failed to send access code email to ${email}: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(`Failed to send email: ${error.message}`);
    }
  }

  async getAssessmentWithQuestions(
    assessmentId: string,
  ): Promise<AssessmentQuestionsResponseDto> {
    try {
      // Fetch assessment details
      const assessment = await this.assessmentRepository.findOne({
        where: {
          assessmentId,
          activeOnWebsite: 1,
          isActive: true,
          status: RQAssessmentStatus.PUBLISHED,
        },
        select: [
          'assessmentId',
          'title',
          'description',
          'instructions',
          'overview',
        ],
      });

      if (!assessment) {
        throw new NotFoundException('Assessment not found or not available');
      }

      // Fetch sections ordered by order field (ASC: 1, 2, 3...)
      const sections = await this.sectionRepository.find({
        where: {
          assessmentId,
        },
        select: ['sectionId', 'title', 'description', 'order', 'isRequired'],
        order: {
          order: 'ASC',
        },
      });

      // Fetch questions for each section, ordered by order field
      const sectionsWithQuestions = await Promise.all(
        sections.map(async (section) => {
          const questions = await this.questionRepository.find({
            where: {
              sectionId: section.sectionId,
            },
            select: [
              'questionId',
              'questionText',
              'questionType',
              'order',
              'isRequired',
              'options',
              'settings',
            ],
            order: {
              order: 'ASC',
            },
          });

          return {
            sectionId: section.sectionId,
            title: section.title,
            description: section.description,
            order: section.order,
            isRequired: section.isRequired,
            questions: questions.map((question) => ({
              questionId: question.questionId,
              questionText: question.questionText,
              questionType: question.questionType,
              order: question.order,
              isRequired: question.isRequired,
              options: question.options,
              settings: question.settings,
            })),
          };
        }),
      );

      this.logger.log(
        `Assessment with questions retrieved successfully for ${assessmentId}`,
      );

      return {
        assessmentId: assessment.assessmentId,
        title: assessment.title,
        description: assessment.description,
        instructions: assessment.instructions,
        overview: assessment.overview,
        sections: sectionsWithQuestions,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to get assessment with questions for ${assessmentId}: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to retrieve assessment with questions',
      );
    }
  }

  async saveExternalAnswers(
    responseId: string,
    answers: SubmitAnswerDto[],
    currentQuestionIndex?: number,
  ): Promise<RQExternalAssessmentAnswer[]> {
    try {
      const response = await this.externalResponseRepository.findOne({
        where: { responseId },
        relations: [
          'assessment',
          'assessment.sections',
          'assessment.sections.questions',
        ],
      });

      if (!response) {
        throw new NotFoundException('Response not found');
      }

      if (response.status === RQResponseStatus.COMPLETED) {
        throw new BadRequestException('Assessment already submitted');
      }

      const savedAnswers: RQExternalAssessmentAnswer[] = [];

      for (const answerDto of answers) {
        // Check if answer already exists
        let answer = await this.externalAnswerRepository.findOne({
          where: {
            responseId,
            questionId: answerDto.questionId,
          },
        });

        if (answer) {
          // Update existing answer
          answer.answerValue = answerDto.answerValue;
        } else {
          // Create new answer
          answer = this.externalAnswerRepository.create({
            responseId,
            questionId: answerDto.questionId,
            answerValue: answerDto.answerValue,
          });
        }

        savedAnswers.push(await this.externalAnswerRepository.save(answer));
      }

      // Update current question index if provided
      if (currentQuestionIndex !== undefined) {
        response.currentQuestionIndex = currentQuestionIndex;
        await this.externalResponseRepository.save(response);
      }

      this.logger.log(
        `Saved ${savedAnswers.length} answers for external response ${responseId}`,
      );

      return savedAnswers;
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      this.logger.error(
        `Failed to save external answers: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to save answers');
    }
  }

  async getExternalAssessmentScores(
    responseId: string,
  ): Promise<{
    domainScores: Record<
      string,
      {
        rawScore: number;
        percentage: number;
        classification: 'Low' | 'Developing' | 'Strong';
        definition: string;
        your_result?: string;
        how_others_may_see_you?: string;
        quick_tip?: string;
      }
    >;
    overallResilienceIndex: number;
  }> {
    try {
      const response = await this.externalResponseRepository.findOne({
        where: { responseId },
        relations: ['assessment'],
      });

      if (!response) {
        throw new NotFoundException('Response not found');
      }

      if (response.status !== RQResponseStatus.COMPLETED) {
        throw new BadRequestException('Assessment not yet completed');
      }

      // Check if domainScores exists and is not empty
      if (
        !response.domainScores ||
        (typeof response.domainScores === 'object' &&
          Object.keys(response.domainScores).length === 0) ||
        !response.overallResilienceIndex
      ) {
        throw new BadRequestException('Results not calculated');
      }

      // Return domain scores in the same format as the regular assessment scores
      // The scores are already stored with all classification details when submitted
      return {
        domainScores: response.domainScores,
        overallResilienceIndex: Number(response.overallResilienceIndex),
      };
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      this.logger.error(
        `Failed to get external assessment scores: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to get assessment scores',
      );
    }
  }

  async getExternalQuestionsWithAnswers(
    responseId: string,
  ): Promise<{
    responseId: string;
    assessmentId: string;
    assessmentTitle: string;
    status: string;
    careerStage: string | null;
    submittedAt: Date | null;
    overallResilienceIndex: number | null;
    sections: Array<{
      sectionId: string;
      sectionName: string;
      sectionDescription: string;
      sectionOrder: number;
      score: number | null;
      questions: Array<{
        questionId: string;
        questionText: string;
        questionOrder: number;
        response: number | string | null;
      }>;
    }>;
  }> {
    try {
      const response = await this.externalResponseRepository.findOne({
        where: { responseId },
        relations: [
          'assessment',
          'assessment.sections',
          'assessment.sections.questions',
          'answers',
        ],
      });

      if (!response) {
        throw new NotFoundException('Response not found');
      }

      // Get all answers for this response from rq_external_assessment_answer table
      const answers = await this.externalAnswerRepository.find({
        where: { responseId },
      });

      // Create a map of answers by questionId
      const answersMap = new Map<string, any>();
      for (const answer of answers) {
        let normalizedValue = answer.answerValue;

        // Normalize answer value to extract the numeric/string value
        if (answer.answerValue !== null && answer.answerValue !== undefined) {
          if (typeof answer.answerValue === 'number') {
            normalizedValue = answer.answerValue;
          } else if (typeof answer.answerValue === 'object') {
            if (answer.answerValue.value !== undefined) {
              normalizedValue = answer.answerValue.value;
            } else if (answer.answerValue.selectedValue !== undefined) {
              normalizedValue = answer.answerValue.selectedValue;
            } else if (answer.answerValue.rating !== undefined) {
              normalizedValue = answer.answerValue.rating;
            }
          } else if (typeof answer.answerValue === 'string') {
            const parsed = Number(answer.answerValue);
            normalizedValue = isNaN(parsed) ? answer.answerValue : parsed;
          }
        }

        answersMap.set(answer.questionId, normalizedValue);
      }

      // Build sections with questions and answers
      const sections = response.assessment.sections
        .sort((a, b) => a.order - b.order)
        .map((section) => {
          // Get score for this section from domain scores if available
          let sectionScore: number | null = null;
          if (response.domainScores && response.domainScores[section.title]) {
            // Use the rawScore rounded to 1 decimal place
            sectionScore =
              Math.round(response.domainScores[section.title].rawScore * 10) /
              10;
          }

          const questions = section.questions
            .sort((a, b) => a.order - b.order)
            .map((question) => ({
              questionId: question.questionId,
              questionText: question.questionText,
              questionOrder: question.order,
              response: answersMap.get(question.questionId) || null,
            }));

          return {
            sectionId: section.sectionId,
            sectionName: section.title,
            sectionDescription: section.description,
            sectionOrder: section.order,
            score: sectionScore,
            questions,
          };
        });

      return {
        responseId: response.responseId,
        assessmentId: response.assessmentId,
        assessmentTitle: response.assessment.title,
        status: response.status,
        careerStage: response.careerStage,
        submittedAt: response.submittedAt,
        overallResilienceIndex: response.overallResilienceIndex
          ? Number(response.overallResilienceIndex)
          : null,
        sections,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to get external questions with answers: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to get questions with answers',
      );
    }
  }

  async getExternalQuestionsWithProgress(
    responseId: string,
  ): Promise<{
    responseId: string;
    assessmentId: string;
    careerStage: string | null;
    currentQuestionIndex: number;
    totalQuestions: number;
    sections: Array<{
      sectionId: string;
      title: string;
      description: string;
      order: number;
      questions: Array<{
        questionId: string;
        questionText: string;
        questionType: string;
        order: number;
        isRequired: boolean;
        options: any;
        hasAnswered: boolean;
        answerValue: any;
        rawAnswerValue?: any;
      }>;
    }>;
  }> {
    try {
      const response = await this.externalResponseRepository.findOne({
        where: { responseId },
        relations: [
          'assessment',
          'assessment.sections',
          'assessment.sections.questions',
        ],
      });

      if (!response) {
        throw new NotFoundException('Response not found');
      }

      // Get all answers for this response from rq_external_assessment_answer table
      const answers = await this.externalAnswerRepository.find({
        where: { responseId },
      });

      // Create a map of answers by questionId
      const answersMap = new Map<
        string,
        { rawValue: any; normalizedValue: any }
      >();

      for (const answer of answers) {
        // Normalize answer value - extract numeric value if it's stored as an object
        let normalizedValue = answer.answerValue;

        if (answer.answerValue !== null && answer.answerValue !== undefined) {
          if (typeof answer.answerValue === 'number') {
            normalizedValue = answer.answerValue;
          } else if (typeof answer.answerValue === 'object') {
            if (answer.answerValue.value !== undefined) {
              normalizedValue = answer.answerValue.value;
            } else if (answer.answerValue.selectedValue !== undefined) {
              normalizedValue = answer.answerValue.selectedValue;
            } else if (answer.answerValue.rating !== undefined) {
              normalizedValue = answer.answerValue.rating;
            } else {
              normalizedValue = answer.answerValue;
            }
          } else if (typeof answer.answerValue === 'string') {
            const parsed = Number(answer.answerValue);
            normalizedValue = isNaN(parsed) ? answer.answerValue : parsed;
          }
        }

        answersMap.set(answer.questionId, {
          rawValue: answer.answerValue,
          normalizedValue: normalizedValue,
        });
      }

      // Build sections with questions and answer status
      const sections = response.assessment.sections
        .sort((a, b) => a.order - b.order)
        .map((section) => ({
          sectionId: section.sectionId,
          title: section.title,
          description: section.description,
          order: section.order,
          questions: section.questions
            .sort((a, b) => a.order - b.order)
            .map((question) => {
              const answerData = answersMap.get(question.questionId);
              const hasAnswer = !!answerData;

              return {
                questionId: question.questionId,
                questionText: question.questionText,
                questionType: question.questionType,
                order: question.order,
                isRequired: question.isRequired,
                options: question.options,
                hasAnswered: hasAnswer,
                answerValue: hasAnswer ? answerData.normalizedValue : null,
                rawAnswerValue: hasAnswer ? answerData.rawValue : null,
              };
            }),
        }));

      const totalQuestions = sections.reduce(
        (sum, section) => sum + section.questions.length,
        0,
      );

      return {
        responseId: response.responseId,
        assessmentId: response.assessmentId,
        careerStage: response.careerStage,
        currentQuestionIndex: response.currentQuestionIndex,
        totalQuestions,
        sections,
      };
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to get external questions with progress: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException(
        'Failed to get questions with progress',
      );
    }
  }

  async generateExternalPDF(responseId: string): Promise<Buffer> {
    try {
      // Get response to get email for student name and check status
      const response = await this.externalResponseRepository.findOne({
        where: { responseId },
        relations: ['externalUser', 'assessment'],
      });

      if (!response) {
        throw new NotFoundException('Response not found');
      }

      // Get questions with answers data
      const questionsData = await this.getExternalQuestionsWithProgress(
        responseId,
      );

      // Get assessment scores - handle case where scores might not be available
      let scoresData: {
        domainScores: Record<
          string,
          {
            rawScore: number;
            percentage: number;
            classification: 'Low' | 'Developing' | 'Strong';
            definition: string;
            your_result?: string;
            how_others_may_see_you?: string;
            quick_tip?: string;
          }
        >;
        overallResilienceIndex: number;
      } | null = null;

      // Check if response has scores directly before calling getExternalAssessmentScores
      if (
        response.status === RQResponseStatus.COMPLETED &&
        response.domainScores &&
        Object.keys(response.domainScores).length > 0 &&
        response.overallResilienceIndex
      ) {
        try {
          scoresData = await this.getExternalAssessmentScores(responseId);
          this.logger.log(
            `Successfully retrieved scores for PDF generation. Domain count: ${Object.keys(scoresData.domainScores).length}`,
          );
        } catch (error: any) {
          // If getExternalAssessmentScores fails but we have scores in response, use them directly
          this.logger.warn(
            `Error getting scores via API, using scores from response directly: ${error?.message || error}`,
          );
          scoresData = {
            domainScores: response.domainScores,
            overallResilienceIndex: Number(response.overallResilienceIndex),
          };
        }
      } else {
        this.logger.warn(
          `Scores not available: status=${response.status}, hasDomainScores=${!!response.domainScores}, hasOverallIndex=${!!response.overallResilienceIndex}`,
        );
        scoresData = null;
      }

      // Read the HTML template
      const templatePath = join(
        process.cwd(),
        'src',
        'modules',
        'rq-resilience',
        'templates',
        'ResilienceQuotient_RQ_ProfessionalReport_Exam.html',
      );
      let htmlContent = await readFile(templatePath, 'utf-8');

      // Replace student name/email in the header (use email from email_access_code)
      const studentEmail = response.externalUser?.email || 'External User';
      htmlContent = await this.replaceExternalStudentName(
        htmlContent,
        studentEmail,
      );

      // Generate dynamic HTML for all sections
      htmlContent = this.generateExternalDynamicSections(
        htmlContent,
        questionsData,
      );

      // Generate section 6 with scores data if available
      if (scoresData && scoresData.domainScores && Object.keys(scoresData.domainScores).length > 0) {
        try {
          htmlContent = this.generateExternalSection6(htmlContent, scoresData);
          this.logger.log('Section 6 generated successfully with scores');
        } catch (error: any) {
          this.logger.error(
            `Error generating section 6: ${error?.message || error}. Continuing without section 6.`,
          );
          // Continue without section 6 if there's an error
        }
      } else {
        this.logger.warn(
          'Skipping section 6 generation as scores are not available or empty',
        );
      }

      // Embed images as base64 data URIs
      this.logger.log('Embedding images in HTML...');
      htmlContent = await this.embedImagesAsBase64(htmlContent);
      this.logger.log('Images embedded successfully');

      // Generate PDF using Puppeteer
      const puppeteer = require('puppeteer');
      const fs = require('fs');

      let launchOptions: any = {
        headless: true,
        args: [
          '--no-sandbox',
          '--disable-setuid-sandbox',
          '--disable-dev-shm-usage',
          '--disable-gpu',
        ],
      };

      // Try to find Chrome/Chromium executable
      let executablePath: string | null = null;
      try {
        const bundledPath = puppeteer.executablePath();
        if (bundledPath && fs.existsSync(bundledPath)) {
          executablePath = bundledPath;
        }
      } catch (error) {
        this.logger.warn('Bundled Chromium not found, trying system Chrome');
      }

      if (!executablePath) {
        const possiblePaths = [
          process.env.CHROME_PATH,
          'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
          'C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe',
        ].filter(Boolean);

        for (const path of possiblePaths) {
          if (path && fs.existsSync(path)) {
            executablePath = path;
            break;
          }
        }
      }

      if (executablePath && fs.existsSync(executablePath)) {
        launchOptions.executablePath = executablePath;
      }

      let browser;
      try {
        browser = await puppeteer.launch(launchOptions);
      } catch (launchError: any) {
        if (
          launchError.message &&
          launchError.message.includes('Browser was not found')
        ) {
          delete launchOptions.executablePath;
          browser = await puppeteer.launch(launchOptions);
        } else {
          throw launchError;
        }
      }

      try {
        const page = await browser.newPage();
        page.setDefaultNavigationTimeout(60000);

        await page.setContent(htmlContent, {
          waitUntil: 'domcontentloaded',
          timeout: 60000,
        });

        const pdfBuffer = await page.pdf({
          format: 'A4',
          margin: { top: '20mm', right: '20mm', bottom: '20mm', left: '20mm' },
          printBackground: true,
          displayHeaderFooter: false,
          timeout: 60000,
        });

        return pdfBuffer;
      } finally {
        await browser.close();
      }
    } catch (error) {
      if (error instanceof NotFoundException) {
        throw error;
      }
      this.logger.error(
        `Failed to generate external PDF: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to generate PDF');
    }
  }

  // Helper methods for PDF generation (simplified versions)
  private async replaceExternalStudentName(
    htmlContent: string,
    email: string,
  ): Promise<string> {
    const escapedName = this.escapeHtml(email);
    const styledButton = `<span style="display: inline-block; background-color: #4048c0; color: #ffffff; padding: 16px 32px; border-radius: 12px; font-weight: 700; font-size: 18pt; font-family: 'Aptos', sans-serif; text-align: center; white-space: nowrap; min-width: 200px; box-sizing: border-box;">${escapedName}</span>`;

    const image9Pattern = /<img[^>]*alt="A purple rectangle with white text"[^>]*>.*?<\/span>/is;
    htmlContent = htmlContent.replace(image9Pattern, styledButton);

    return htmlContent;
  }

  private generateExternalDynamicSections(
    htmlContent: string,
    questionsData: {
      sections: Array<{
        sectionId: string;
        title: string;
        order: number;
        questions: Array<{
          questionText: string;
          answerValue: any;
        }>;
      }>;
    },
  ): string {
    // This is a simplified version - for full implementation, copy the methods from RQResilienceService
    // For now, return the HTML as-is (sections will be populated from template)
    return htmlContent;
  }

  private generateExternalSection6(
    htmlContent: string,
    scoresData: {
      domainScores: Record<
        string,
        {
          rawScore: number;
          percentage: number;
          classification: 'Low' | 'Developing' | 'Strong';
          definition: string;
          your_result?: string;
          how_others_may_see_you?: string;
          quick_tip?: string;
        }
      >;
      overallResilienceIndex: number;
    },
  ): string {
    // This is a simplified version - for full implementation, copy the method from RQResilienceService
    // For now, return the HTML as-is (section 6 will be populated from template)
    return htmlContent;
  }

  private async embedImagesAsBase64(htmlContent: string): Promise<string> {
    try {
      const imagesDir = join(process.cwd(), 'src', 'assets', 'images');
      const imagePattern = /src="images\/(image\d+\.png)"/gi;
      const imageMatches = [...htmlContent.matchAll(imagePattern)];

      if (imageMatches.length === 0) {
        return htmlContent;
      }

      const uniqueImages = new Set<string>();
      imageMatches.forEach((match) => {
        if (match[1]) {
          uniqueImages.add(match[1]);
        }
      });

      const imageBase64Map: Record<string, string> = {};

      for (const imageName of uniqueImages) {
        try {
          const imagePath = join(imagesDir, imageName);
          const imageBuffer = await readFile(imagePath);
          const base64 = imageBuffer.toString('base64');
          imageBase64Map[imageName] = `data:image/png;base64,${base64}`;
        } catch (error) {
          this.logger.error(`Failed to load image ${imageName}: ${error.message}`);
        }
      }

      let updatedHtml = htmlContent;
      for (const [imageName, dataUri] of Object.entries(imageBase64Map)) {
        const pattern = new RegExp(
          `src="images/${imageName.replace('.', '\\.')}"`,
          'gi',
        );
        updatedHtml = updatedHtml.replace(pattern, `src="${dataUri}"`);
      }

      return updatedHtml;
    } catch (error) {
      this.logger.error(`Error embedding images: ${error.message}`);
      return htmlContent;
    }
  }

  private escapeHtml(text: string): string {
    const map: { [key: string]: string } = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    };
    return text.replace(/[&<>"']/g, (m) => map[m]);
  }

  /**
   * Section definitions mapping
   * Maps section titles to their definitions
   */
  private readonly SECTION_DEFINITIONS: Record<string, string> = {
    'Voice & Contribution': 'The confidence to speak up and share ideas',
    'Clarity & Expectations': 'Understanding roles, goals, and direction.',
    'Trust & Accountability':
      'Reliability and follow-through in relationships and teams.',
    'Support & Belonging': 'Valuing differences and fostering belonging.',
    'Emotional Regulation':
      'Managing emotions effectively under pressure and stress.',
    'Problem-Solving & Initiative':
      'Constructive decision-making and persistence through obstacles.',
    'Adaptability & Support':
      'Flexibility under pressure and seeking help when needed.',
    'Growth Mindset & Learning':
      'Openness to feedback and learning from mistakes.',
  };

  /**
   * Classification details mapping
   * Maps section names and classification levels to detailed feedback
   */
  private readonly CLASSIFICATION_DETAILS: Record<
    string,
    Record<
      string,
      {
        definition: string;
        your_result: string;
        how_others_may_see_you: string;
        quick_tip: string;
      }
    >
  > = {
    'Voice & Contribution': {
      Low: {
        definition: 'The confidence to speak up and share ideas.',
        your_result:
          'You may hesitate to contribute, especially in unfamiliar or high-stakes situations.',
        how_others_may_see_you: 'Quiet, cautious, or disengaged.',
        quick_tip: 'Start by sharing one small idea in group settings.',
      },
      Medium: {
        definition: 'The confidence to speak up and share ideas.',
        your_result:
          'You often contribute but may hold back depending on the context.',
        how_others_may_see_you:
          'Engaged and thoughtful, but sometimes reserved.',
        quick_tip:
          'Practice speaking up early in discussions to build momentum.',
      },
      High: {
        definition: 'The confidence to speak up and share ideas.',
        your_result:
          'You confidently voice your ideas and encourage others to do the same.',
        how_others_may_see_you:
          'Proactive, engaged, and a positive contributor.',
        quick_tip:
          'Use your confidence to draw quieter voices into the conversation.',
      },
    },
    'Clarity & Expectations': {
      Low: {
        definition: 'Understanding roles, goals, and direction.',
        your_result:
          'You may feel unsettled when goals are unclear or shifting.',
        how_others_may_see_you: 'Needing reassurance or direction.',
        quick_tip: 'Ask clarifying questions at the start of new tasks.',
      },
      Medium: {
        definition: 'Understanding roles, goals, and direction.',
        your_result:
          'You do well with clear expectations but may feel uneasy in ambiguity.',
        how_others_may_see_you:
          'Reliable when things are structured, occasionally uncertain in change.',
        quick_tip: 'Break unclear goals into smaller, actionable steps.',
      },
      High: {
        definition: 'Understanding roles, goals, and direction.',
        your_result:
          'You adjust well to changing goals and remain confident in uncertainty.',
        how_others_may_see_you: 'Dependable, proactive, and adaptable.',
        quick_tip: 'Help others by modeling calm in ambiguous situations.',
      },
    },
    'Support & Belonging': {
      Low: {
        definition: 'Valuing differences and fostering belonging.',
        your_result: 'You may overlook perspectives different from your own.',
        how_others_may_see_you: 'Closed off or selective in relationships.',
        quick_tip:
          'Intentionally ask for input from someone different than you.',
      },
      Medium: {
        definition: 'Valuing differences and fostering belonging.',
        your_result:
          'You generally respect others but may not always ensure inclusion.',
        how_others_may_see_you:
          'Approachable, but sometimes unaware of quieter voices.',
        quick_tip: 'Pause to ensure everyone has had a chance to contribute.',
      },
      High: {
        definition: 'Valuing differences and fostering belonging.',
        your_result:
          'You actively welcome diverse perspectives and create belonging.',
        how_others_may_see_you: 'Inclusive, approachable, and trustworthy.',
        quick_tip: 'Continue modeling inclusion by inviting others to share.',
      },
    },
    'Growth Mindset & Learning': {
      Low: {
        definition: 'Openness to feedback and learning from mistakes.',
        your_result: 'You may resist or take feedback personally.',
        how_others_may_see_you: 'Sensitive or defensive.',
        quick_tip:
          'Reframe feedback as information about the task, not yourself.',
      },
      Medium: {
        definition: 'Openness to feedback and learning from mistakes.',
        your_result:
          'You are generally open but may feel uneasy with critique.',
        how_others_may_see_you:
          'Coachable and adaptable, but occasionally sensitive.',
        quick_tip: 'Ask clarifying questions to better understand feedback.',
      },
      High: {
        definition: 'Openness to feedback and learning from mistakes.',
        your_result: 'You embrace feedback as an opportunity to improve.',
        how_others_may_see_you: 'Adaptable, reflective, and growth-oriented.',
        quick_tip: 'Share with others how feedback has helped you grow.',
      },
    },
    'Trust & Accountability': {
      Low: {
        definition: 'Reliability and follow-through in relationships.',
        your_result: 'You may struggle to follow through under stress.',
        how_others_may_see_you: 'Inconsistent or unreliable.',
        quick_tip: 'Use reminders or check-ins to reinforce commitments.',
      },
      Medium: {
        definition: 'Reliability and follow-through in relationships.',
        your_result:
          'You try to be dependable but sometimes slip in consistency.',
        how_others_may_see_you: 'Well-intentioned but not always steady.',
        quick_tip: 'Communicate proactively when you cannot meet expectations.',
      },
      High: {
        definition: 'Reliability and follow-through in relationships.',
        your_result: 'You consistently follow through and own your outcomes.',
        how_others_may_see_you: 'Trustworthy, dependable, and accountable.',
        quick_tip: 'Model accountability by sharing your commitments openly.',
      },
    },
    'Adaptability & Support': {
      Low: {
        definition: 'Flexibility under pressure and willingness to seek help.',
        your_result:
          'Sudden change may feel overwhelming and asking for help feels difficult.',
        how_others_may_see_you: 'Rigid or resistant to change.',
        quick_tip: 'Practice small daily changes to build flexibility.',
      },
      Medium: {
        definition: 'Flexibility under pressure and willingness to seek help.',
        your_result:
          'You adapt fairly well but take time when change is sudden.',
        how_others_may_see_you: 'Flexible, though occasionally hesitant.',
        quick_tip:
          'Identify one supportive person to lean on during transitions.',
      },
      High: {
        definition: 'Flexibility under pressure and willingness to seek help.',
        your_result:
          'You handle change with agility and seek or offer support as needed.',
        how_others_may_see_you:
          'Resourceful, supportive, and steady under pressure.',
        quick_tip: 'Share strategies that help you adjust quickly.',
      },
    },
    'Emotional Regulation': {
      Low: {
        definition: 'Connection to purpose, values, and personal drive.',
        your_result:
          'You may struggle to see meaning in daily tasks, leading to dips in motivation.',
        how_others_may_see_you: 'Disengaged or uncertain about direction.',
        quick_tip: 'Reflect on why your efforts matter to your future.',
      },
      Medium: {
        definition: 'Connection to purpose, values, and personal drive.',
        your_result:
          'You find purpose at times but can lose drive under stress.',
        how_others_may_see_you:
          'Committed, though not always consistent in energy.',
        quick_tip: 'Link small tasks back to your bigger goals.',
      },
      High: {
        definition: 'Connection to purpose, values, and personal drive.',
        your_result:
          'You are energized by values and purpose, sustaining motivation even in challenges.',
        how_others_may_see_you: 'Passionate, inspiring, and committed.',
        quick_tip: 'Share your "why" to encourage others.',
      },
    },
    'Problem-Solving & Initiative': {
      Low: {
        definition: 'Constructive decision-making and persistence.',
        your_result:
          'You may second-guess yourself and avoid decisions under pressure.',
        how_others_may_see_you: 'Hesitant or lacking confidence.',
        quick_tip: 'Break challenges into smaller steps to build momentum.',
      },
      Medium: {
        definition: 'Constructive decision-making and persistence.',
        your_result:
          'You solve problems effectively but sometimes hesitate in complex situations.',
        how_others_may_see_you: 'Thoughtful, but occasionally cautious.',
        quick_tip: 'Build confidence by tracking decisions that worked well.',
      },
      High: {
        definition: 'Constructive decision-making and persistence.',
        your_result:
          'You approach problems with confidence and persist through obstacles.',
        how_others_may_see_you: 'Resourceful, steady, and solution-focused.',
        quick_tip: 'Teach others how you approach problem-solving.',
      },
    },
  };

  /**
   * Map internal classification to user-facing classification
   */
  private mapClassificationToUserFacing(
    classification: 'Low' | 'Developing' | 'Strong',
  ): 'Low' | 'Medium' | 'High' {
    switch (classification) {
      case 'Low':
        return 'Low';
      case 'Developing':
        return 'Medium';
      case 'Strong':
        return 'High';
      default:
        return 'Medium';
    }
  }

  /**
   * Get classification details for a section
   */
  private getClassificationDetails(
    sectionTitle: string,
    classification: 'Low' | 'Developing' | 'Strong',
  ): {
    definition: string;
    your_result: string;
    how_others_may_see_you: string;
    quick_tip: string;
  } | null {
    const userFacingClassification =
      this.mapClassificationToUserFacing(classification);
    const sectionDetails = this.CLASSIFICATION_DETAILS[sectionTitle];

    if (!sectionDetails) {
      return null;
    }

    const classificationDetails = sectionDetails[userFacingClassification];

    if (!classificationDetails) {
      return null;
    }

    return classificationDetails;
  }

  /**
   * Calculate domain scores and overall resilience index
   * Supports both Likert Scale (1-5) and Rating (1-10 or custom) question types
   */
  private calculateExternalScores(
    sections: RQAssessmentSection[],
    answers: RQExternalAssessmentAnswer[],
  ): {
    domainScores: Record<
      string,
      {
        rawScore: number;
        percentage: number;
        classification: 'Low' | 'Developing' | 'Strong';
        definition: string;
        your_result?: string;
        how_others_may_see_you?: string;
        quick_tip?: string;
      }
    >;
    overallResilienceIndex: number;
  } {
    const domainScores: Record<
      string,
      {
        rawScore: number;
        percentage: number;
        classification: 'Low' | 'Developing' | 'Strong';
        definition: string;
        your_result?: string;
        how_others_may_see_you?: string;
        quick_tip?: string;
      }
    > = {};

    // Calculate score for each domain (section)
    for (const section of sections) {
      const sectionAnswers = answers.filter((a) =>
        section.questions.some((q) => q.questionId === a.questionId),
      );

      if (sectionAnswers.length === 0) {
        continue;
      }

      // Extract numeric values from answers, handling different question types
      const values: number[] = [];
      const questionScales: number[] = [];

      for (const answer of sectionAnswers) {
        let value: number;
        if (typeof answer.answerValue === 'number') {
          value = answer.answerValue;
        } else if (
          typeof answer.answerValue === 'object' &&
          answer.answerValue.value !== undefined
        ) {
          value = Number(answer.answerValue.value);
        } else if (typeof answer.answerValue === 'string') {
          value = Number(answer.answerValue);
        } else {
          continue;
        }

        // Find the question to determine scale and reverse scoring
        const question = section.questions.find(
          (q) => q.questionId === answer.questionId,
        );
        if (!question) {
          continue;
        }

        // Determine max scale value based on question type
        let maxScaleValue: number;
        if (question.questionType === RQQuestionType.LIKERT_SCALE) {
          maxScaleValue = 5;
        } else if (question.questionType === RQQuestionType.RATING) {
          maxScaleValue = question.options?.max || 10;
        } else {
          continue;
        }

        // Validate value is within the scale range
        if (value >= 1 && value <= maxScaleValue) {
          // Check if question is reverse scored
          if (question.settings && question.settings.reverseScored) {
            value = maxScaleValue + 1 - value;
          }
          values.push(value);
          questionScales.push(maxScaleValue);
        }
      }

      if (values.length === 0) {
        continue;
      }

      // Calculate raw score (average)
      const rawScore =
        values.reduce((sum, val) => sum + val, 0) / values.length;

      // Use the most common scale value for percentage calculation
      const maxScaleValue =
        questionScales.length > 0
          ? Math.max(...questionScales)
          : 5;

      // Calculate percentage: (Raw Score ÷ maxScaleValue) × 100
      const percentage = (rawScore / maxScaleValue) * 100;

      // Classify: 0-40%: Low, 41-70%: Developing, 71-100%: Strong
      let classification: 'Low' | 'Developing' | 'Strong';
      if (percentage <= 40) {
        classification = 'Low';
      } else if (percentage <= 70) {
        classification = 'Developing';
      } else {
        classification = 'Strong';
      }

      // Get definition for this section
      const definition =
        this.SECTION_DEFINITIONS[section.title] || section.description || '';

      // Get classification details
      const classificationDetails = this.getClassificationDetails(
        section.title,
        classification,
      );

      domainScores[section.title] = {
        rawScore: Math.round(rawScore * 100) / 100,
        percentage: Math.round(percentage * 100) / 100,
        classification,
        definition: classificationDetails?.definition || definition,
        your_result: classificationDetails?.your_result,
        how_others_may_see_you: classificationDetails?.how_others_may_see_you,
        quick_tip: classificationDetails?.quick_tip,
      };
    }

    // Calculate overall resilience index (mean of all domain percentages)
    const percentages = Object.values(domainScores).map((ds) => ds.percentage);
    const overallResilienceIndex =
      percentages.length > 0
        ? percentages.reduce((sum, p) => sum + p, 0) / percentages.length
        : 0;

    return {
      domainScores,
      overallResilienceIndex: Math.round(overallResilienceIndex * 100) / 100,
    };
  }

  async submitExternalAssessment(
    responseId: string,
  ): Promise<{
    domainScores: Record<
      string,
      {
        rawScore: number;
        percentage: number;
        classification: 'Low' | 'Developing' | 'Strong';
        definition: string;
        your_result?: string;
        how_others_may_see_you?: string;
        quick_tip?: string;
      }
    >;
    overallResilienceIndex: number;
  }> {
    try {
      const response = await this.externalResponseRepository.findOne({
        where: { responseId },
        relations: [
          'assessment',
          'assessment.sections',
          'assessment.sections.questions',
        ],
      });

      if (!response) {
        throw new NotFoundException('Response not found');
      }

      if (response.status === RQResponseStatus.COMPLETED) {
        throw new BadRequestException('Assessment already submitted');
      }

      // Get all answers for this response from rq_external_assessment_answer table
      const answers = await this.externalAnswerRepository.find({
        where: { responseId },
      });

      // Validate all required questions are answered
      for (const section of response.assessment.sections) {
        for (const question of section.questions) {
          if (question.isRequired) {
            const hasAnswer = answers.some(
              (a) => a.questionId === question.questionId,
            );
            if (!hasAnswer) {
              throw new BadRequestException(
                `Required question "${question.questionText}" is not answered`,
              );
            }
          }
        }
      }

      // Calculate scores
      const { domainScores, overallResilienceIndex } =
        this.calculateExternalScores(response.assessment.sections, answers);

      // Update response with scores
      response.status = RQResponseStatus.COMPLETED;
      response.submittedAt = new Date();
      response.domainScores = domainScores;
      response.overallResilienceIndex = overallResilienceIndex;

      // Save the response but return only the scores
      await this.externalResponseRepository.save(response);

      // Return only domain scores and overall resilience index
      return {
        domainScores,
        overallResilienceIndex,
      };
    } catch (error) {
      if (
        error instanceof NotFoundException ||
        error instanceof BadRequestException
      ) {
        throw error;
      }
      this.logger.error(
        `Failed to submit external assessment: ${error.message}`,
        error.stack,
      );
      throw new InternalServerErrorException('Failed to submit assessment');
    }
  }
}

