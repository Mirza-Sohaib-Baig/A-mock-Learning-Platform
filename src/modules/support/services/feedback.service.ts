import { Injectable, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Feedback } from '../entities/feedback.entity';
import { CreateFeedbackDto } from '../dto/create-feedback.dto';
import { FeedbackResponseDto } from '../dto/feedback-response.dto';

@Injectable()
export class FeedbackService {
  private readonly logger = new Logger(FeedbackService.name);

  constructor(
    @InjectRepository(Feedback)
    private readonly feedbackRepository: Repository<Feedback>,
  ) {}

  async create(
    dto: CreateFeedbackDto,
    userId?: string,
  ): Promise<FeedbackResponseDto> {
    const feedback = this.feedbackRepository.create({
      ...dto,
      userId: userId || null,
    });

    const saved = await this.feedbackRepository.save(feedback);
    this.logger.log(
      `Feedback submitted: ${saved.feedbackId} (rating: ${saved.rating})`,
    );
    return this.map(saved);
  }

  async findAll(
    rating?: number,
    limit?: number,
    offset?: number,
  ): Promise<{ feedback: FeedbackResponseDto[]; total: number }> {
    const qb = this.feedbackRepository
      .createQueryBuilder('feedback')
      .orderBy('feedback.createdAt', 'DESC');

    if (rating !== undefined) {
      qb.where('feedback.rating = :rating', { rating });
    }

    const total = await qb.getCount();

    if (limit !== undefined) {
      qb.take(limit);
    }
    if (offset !== undefined) {
      qb.skip(offset);
    }

    const feedback = await qb.getMany();
    return {
      feedback: feedback.map((f) => this.map(f)),
      total,
    };
  }

  private map(feedback: Feedback): FeedbackResponseDto {
    return {
      feedbackId: feedback.feedbackId,
      userId: feedback.userId || null,
      rating: feedback.rating,
      feedbackText: feedback.feedbackText,
      createdAt: feedback.createdAt,
    };
  }
}
