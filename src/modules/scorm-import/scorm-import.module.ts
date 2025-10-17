import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScormImportController } from './controllers/scorm-import.controller';
import { ScormImportService } from './services/scorm-import.service';
import { ScormPackageService } from './services/scorm-package.service';
import { ScormImport } from './entities/scorm-import.entity';
import { ScormImportLog } from './entities/scorm-import-log.entity';
import { Attachment } from '../attachments/entities/attachment.entity';
import { AttachmentsModule } from '../attachments/attachments.module';
import { CoursesModule } from '../courses/courses.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      ScormImport,
      ScormImportLog,
      Attachment,
    ]),
    AttachmentsModule,
    CoursesModule,
  ],
  controllers: [ScormImportController],
  providers: [
    ScormImportService,
    ScormPackageService,
  ],
  exports: [
    ScormImportService,
    ScormPackageService,
  ],
})
export class ScormImportModule {}



