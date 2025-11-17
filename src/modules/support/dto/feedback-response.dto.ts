export class FeedbackResponseDto {
  feedbackId: string;
  userId: string | null;
  rating: number;
  feedbackText: string;
  createdAt: Date;
}

