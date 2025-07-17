import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersController } from './controllers/users.controller';
import { UsersService } from './services/users.service';
import { User } from './entities/user.entity';
import { UserRepository } from "./repositories/user.repository";
import { Role } from '../roles/entities/role.entity';

@Module({
  imports: [TypeOrmModule.forFeature([User, UserRepository, Role])],
  controllers: [UsersController],
  providers: [UsersService, UserRepository],
  exports: [UsersService, TypeOrmModule, UserRepository],
})
export class UsersModule { }