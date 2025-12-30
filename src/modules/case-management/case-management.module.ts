import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CaseManagementService } from './services/case-management.service';
import { CaseManagementController } from './controllers/case-management.controller';
import { Case } from './entities/case.entity';
import { CaseNote } from './entities/case-note.entity';
import { User } from '../users/entities/user.entity';
import { Course } from '../courses/entities/course.entity';
import { RbacModule } from '../rbac/rbac.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Case, CaseNote, User, Course]),
    RbacModule,
  ],
  controllers: [CaseManagementController],
  providers: [CaseManagementService],
  exports: [CaseManagementService],
})
export class CaseManagementModule {}

