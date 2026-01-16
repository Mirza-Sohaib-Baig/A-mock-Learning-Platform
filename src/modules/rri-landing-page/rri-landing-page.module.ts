import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { RQResilienceAssessment } from '../rq-resilience/entities/rq-resilience-assessment.entity';
import { RQAssessmentSection } from '../rq-resilience/entities/rq-assessment-section.entity';
import { RQAssessmentQuestion } from '../rq-resilience/entities/rq-assessment-question.entity';
import { RQExternalAssessmentResponse } from '../rq-resilience/entities/rq-external-assessment-response.entity';
import { RQExternalAssessmentAnswer } from '../rq-resilience/entities/rq-external-assessment-answer.entity';
import { EmailAccessCode } from './entities/email-access-code.entity';
import { RriLandingPageService } from './services/rri-landing-page.service';
import { RriLandingPageController } from './controllers/rri-landing-page.controller';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      RQResilienceAssessment,
      RQAssessmentSection,
      RQAssessmentQuestion,
      RQExternalAssessmentResponse,
      RQExternalAssessmentAnswer,
      EmailAccessCode,
    ]),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET') || 'your_secret_key',
        signOptions: { expiresIn: '24h' },
      }),
      inject: [ConfigService],
    }),
    ConfigModule, // Ensure ConfigModule is available for email configuration
  ],
  controllers: [RriLandingPageController],
  providers: [RriLandingPageService],
  exports: [RriLandingPageService],
})
export class RriLandingPageModule {}

