import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEmail,
  IsEnum,
} from 'class-validator';
import { IdeaImportanceLevel } from '../entities/new-idea.entity';

export class CreateNewIdeaDto {
  @IsString()
  @IsNotEmpty()
  whatToDo: string;

  @IsString()
  @IsNotEmpty()
  howItHelps: string;

  @IsEnum(IdeaImportanceLevel)
  importanceLevel: IdeaImportanceLevel;

  @IsOptional()
  @IsEmail()
  email?: string;
}
