import { ApiProperty } from '@nestjs/swagger';
import { IsOptional, IsInt, Min, Max, IsEnum, IsString } from 'class-validator';
import { Transform } from 'class-transformer';

export enum CommentsSortBy {
  NEWEST = 'newest',
  OLDEST = 'oldest',
  MOST_LIKED = 'most_liked',
  MOST_RECENT = 'most_recent',
}

export class CommentsQueryDto {
  @ApiProperty({
    description: 'Page number for pagination',
    example: 1,
    minimum: 1,
    default: 1,
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsInt({ message: 'Page must be an integer' })
  @Min(1, { message: 'Page must be at least 1' })
  page?: number = 1;

  @ApiProperty({
    description: 'Number of comments per page',
    example: 10,
    minimum: 1,
    maximum: 50,
    default: 10,
    required: false,
  })
  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsInt({ message: 'Limit must be an integer' })
  @Min(1, { message: 'Limit must be at least 1' })
  @Max(50, { message: 'Limit cannot exceed 50' })
  limit?: number = 10;

  @ApiProperty({
    description: 'Sort order for comments',
    enum: CommentsSortBy,
    example: CommentsSortBy.MOST_RECENT,
    default: CommentsSortBy.MOST_RECENT,
    required: false,
  })
  @IsOptional()
  @IsEnum(CommentsSortBy, { message: 'Invalid sort option' })
  sortBy?: CommentsSortBy = CommentsSortBy.MOST_RECENT;

  @ApiProperty({
    description: 'Search term to filter comments',
    example: 'personality test',
    required: false,
  })
  @IsOptional()
  @IsString({ message: 'Search term must be a string' })
  search?: string;
}
