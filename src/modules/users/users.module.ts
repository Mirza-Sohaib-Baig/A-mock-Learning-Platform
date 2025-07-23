import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersController } from './controllers/users.controller';
import { UsersService } from './services/users.service';
import { User } from './entities/user.entity';
import { UserRepository } from "./repositories/user.repository";
import { Role } from '../roles/entities/role.entity';
import { EmailService } from './services/email.service';
import { UserUtilsService } from './services/user-utils.service';

@Module({
  imports: [TypeOrmModule.forFeature([User, UserRepository, Role])],
  controllers: [UsersController],
  providers: [UsersService, UserRepository, EmailService, UserUtilsService],
  exports: [UsersService, TypeOrmModule, UserRepository],
})
export class UsersModule { }