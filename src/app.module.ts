import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from './modules/users/users.module';
import { typeOrmConfig } from './config/database.config';
import { AuthModule } from './modules/auth/auth.module';
import { CoursesModule } from './modules/courses/courses.module';
import { JwtModule } from '@nestjs/jwt';
import { RolesModule } from './modules/roles/roles.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { ExamsModule } from './modules/exams/exams.module';
import { QuestionLibraryModule } from './modules/question-library/question-library.module';
import { ResourcesModule } from './modules/resources/resources.module';
import { CategoriesModule } from './modules/categories/categories.module';
import { AttachmentsModule } from './modules/attachments/attachments.module';
import { QuestionLibraryModule } from './modules/question-library/question-library.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: '.env',
    }),
    TypeOrmModule.forRoot(typeOrmConfig),
    UsersModule,
    AuthModule,
    CoursesModule,
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'your_secret_key',
      signOptions: { expiresIn: '2h' }, // Fixed: Consistent with auth.service.ts
    }),
    RolesModule,
    PermissionsModule,
    ExamsModule,
    QuestionLibraryModule, // Added ExamsModule
    ExamsModule, // Added ExamsModule
    ResourcesModule, // Added ResourcesModule
    CategoriesModule, // Added CategoriesModule
    AttachmentsModule, // Added AttachmentsModule
    ExamsModule,
    QuestionLibraryModule, // Added ExamsModule
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
