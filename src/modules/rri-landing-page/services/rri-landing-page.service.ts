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
import { RQResilienceAssessment } from '../../rq-resilience/entities/rq-resilience-assessment.entity';
import { RQAssessmentSection } from '../../rq-resilience/entities/rq-assessment-section.entity';
import { RQAssessmentQuestion } from '../../rq-resilience/entities/rq-assessment-question.entity';
import { RQAssessmentStatus } from '../../rq-resilience/enums/assessment-status.enum';
import { LandingPageAssessmentDto } from '../dto/landing-page-assessment.dto';
import { EmailAccessCode } from '../entities/email-access-code.entity';
import { AssessmentQuestionsResponseDto } from '../dto/assessment-questions.dto';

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

      this.logger.log(`Access code verified successfully for ${email}`);

      return {
        accessToken,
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

      // Send email using nodemailer
      const mailOptions = {
        from: `"Stellar LMS" <${fromEmail}>`,
        to: email,
        subject: subject,
        html: htmlContent,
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
}

