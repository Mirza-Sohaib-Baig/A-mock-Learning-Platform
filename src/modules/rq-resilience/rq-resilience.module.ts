import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RQResilienceAssessment } from './entities/rq-resilience-assessment.entity';
import { RQAssessmentSection } from './entities/rq-assessment-section.entity';
import { RQAssessmentQuestion } from './entities/rq-assessment-question.entity';
import { RQAssessmentResponse } from './entities/rq-assessment-response.entity';
import { RQAssessmentAnswer } from './entities/rq-assessment-answer.entity';
import { RQExternalAssessmentResponse } from './entities/rq-external-assessment-response.entity';
import { RQExternalAssessmentAnswer } from './entities/rq-external-assessment-answer.entity';
import { RQAssessmentOrganization } from './entities/rq-assessment-organization.entity';
import { EmailAccessCode } from '../rri-landing-page/entities/email-access-code.entity';
import { Organization } from '../organizations/entities/organization.entity';
import { CourseEnrollment } from '../courses/entities/course-enrollment.entity';
import { User } from '../users/entities/user.entity';
import { RQResilienceService } from './services/rq-resilience.service';
import { RQResilienceController } from './controllers/rq-resilience.controller';
import { RbacModule } from '../rbac/rbac.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      RQResilienceAssessment,
      RQAssessmentSection,
      RQAssessmentQuestion,
      RQAssessmentResponse,
      RQAssessmentAnswer,
      RQExternalAssessmentResponse,
      RQExternalAssessmentAnswer,
      RQAssessmentOrganization,
      EmailAccessCode,
      Organization,
      CourseEnrollment,
      User,
    ]),
    RbacModule,
  ],
  controllers: [RQResilienceController],
  providers: [RQResilienceService],
  exports: [RQResilienceService],
})
export class RQResilienceModule {}
