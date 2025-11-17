import { IdeaImportanceLevel, IdeaStatus } from '../entities/new-idea.entity';

export class NewIdeaResponseDto {
  ideaId: string;
  userId: string | null;
  email: string | null;
  whatToDo: string;
  howItHelps: string;
  importanceLevel: IdeaImportanceLevel;
  status: IdeaStatus;
  createdAt: Date;
  updatedAt: Date;
}

