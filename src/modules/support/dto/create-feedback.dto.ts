import { IsInt, Min, Max, IsString, IsNotEmpty } from 'class-validator';

export class CreateFeedbackDto {
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @IsString()
  @IsNotEmpty()
  feedbackText: string;
}

