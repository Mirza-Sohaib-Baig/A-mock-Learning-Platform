import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { SupportTicketsService } from './services/support-tickets.service';
import { FeedbackService } from './services/feedback.service';
import { NewIdeasService } from './services/new-ideas.service';
import { SupportTicketsController } from './controllers/support-tickets.controller';
import { FeedbackController } from './controllers/feedback.controller';
import { NewIdeasController } from './controllers/new-ideas.controller';
import { SupportTicket } from './entities/support-ticket.entity';
import { SupportTicketComment } from './entities/support-ticket-comment.entity';
import { Feedback } from './entities/feedback.entity';
import { NewIdea } from './entities/new-idea.entity';
import { User } from '../users/entities/user.entity';
import { AttachmentsModule } from '../attachments/attachments.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      SupportTicket,
      SupportTicketComment,
      Feedback,
      NewIdea,
      User,
    ]),
    AttachmentsModule,
  ],
  controllers: [
    SupportTicketsController,
    FeedbackController,
    NewIdeasController,
  ],
  providers: [SupportTicketsService, FeedbackService, NewIdeasService],
  exports: [SupportTicketsService, FeedbackService, NewIdeasService],
})
export class SupportModule {}
