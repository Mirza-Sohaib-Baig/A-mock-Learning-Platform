import { ApiProperty } from '@nestjs/swagger';

export class UserInfoDto {
  @ApiProperty({
    description: 'User first name',
    example: 'John',
  })
  firstName: string;

  @ApiProperty({
    description: 'User last name',
    example: 'Doe',
  })
  lastName: string;

  @ApiProperty({
    description: 'User profile image URL',
    example: 'https://example.com/profile.jpg',
    nullable: true,
  })
  imageUrl: string | null;
}

export class ReplyToUserInfoDto {
  @ApiProperty({
    description: 'Reply to user first name',
    example: 'Jane',
  })
  firstName: string;

  @ApiProperty({
    description: 'Reply to user last name',
    example: 'Doe',
  })
  lastName: string;
}

export class CommentReplyResponseDto {
  @ApiProperty({
    description: 'Reply ID',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  })
  replyId: string;

  @ApiProperty({
    description: 'Comment ID this reply belongs to',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  })
  commentId: string;

  @ApiProperty({
    description: 'User ID who made the reply',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  })
  userId: string;

  @ApiProperty({
    description: 'Parent reply ID if this is a nested reply',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    nullable: true,
  })
  parentReplyId: string | null;

  @ApiProperty({
    description: 'User ID being replied to',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
    nullable: true,
  })
  replyToUserId: string | null;

  @ApiProperty({
    description: 'Reply content',
    example:
      'Loved the personality test! It was a great way to understand my strengths and weaknesses.',
  })
  content: string;

  @ApiProperty({
    description: 'Whether the reply is active',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({
    description: 'Whether the reply has been edited',
    example: false,
  })
  isEdited: boolean;

  @ApiProperty({
    description: 'When the reply was edited',
    example: '2024-01-15T10:30:00Z',
    nullable: true,
  })
  editedAt: Date | null;

  @ApiProperty({
    description: 'Number of likes on this reply',
    example: 5,
  })
  likesCount: number;

  @ApiProperty({
    description: 'Number of dislikes on this reply',
    example: 1,
  })
  dislikesCount: number;

  @ApiProperty({
    description: 'Number of nested replies',
    example: 2,
  })
  nestedRepliesCount: number;

  @ApiProperty({
    description: 'Whether the current user has liked this reply',
    example: false,
  })
  isLikedByCurrentUser: boolean;

  @ApiProperty({
    description: 'Whether the current user has disliked this reply',
    example: false,
  })
  isDislikedByCurrentUser: boolean;

  @ApiProperty({
    description: 'Reply creation date',
    example: '2024-01-15T10:00:00Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Reply last update date',
    example: '2024-01-15T10:00:00Z',
  })
  updatedAt: Date;

  @ApiProperty({
    description: 'User information',
    type: UserInfoDto,
  })
  userInfo: UserInfoDto;

  @ApiProperty({
    description: 'Reply to user information',
    type: ReplyToUserInfoDto,
    nullable: true,
  })
  replyToUserInfo: ReplyToUserInfoDto | null;

  @ApiProperty({
    description: 'Nested replies',
    type: [CommentReplyResponseDto],
  })
  nestedReplies?: CommentReplyResponseDto[];
}

export class CourseCommentResponseDto {
  @ApiProperty({
    description: 'Comment ID',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  })
  commentId: string;

  @ApiProperty({
    description: 'Course ID',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  })
  courseId: string;

  @ApiProperty({
    description: 'User ID who made the comment',
    example: 'f47ac10b-58cc-4372-a567-0e02b2c3d479',
  })
  userId: string;

  @ApiProperty({
    description: 'Comment content',
    example:
      'This career guide gave me a clearer idea of what roles suit my personality. Super helpful!',
  })
  content: string;

  @ApiProperty({
    description: 'Whether the comment is active',
    example: true,
  })
  isActive: boolean;

  @ApiProperty({
    description: 'Whether the comment has been edited',
    example: false,
  })
  isEdited: boolean;

  @ApiProperty({
    description: 'When the comment was edited',
    example: '2024-01-15T10:30:00Z',
    nullable: true,
  })
  editedAt: Date | null;

  @ApiProperty({
    description: 'Number of likes on this comment',
    example: 2,
  })
  likesCount: number;

  @ApiProperty({
    description: 'Number of dislikes on this comment',
    example: 0,
  })
  dislikesCount: number;

  @ApiProperty({
    description: 'Number of replies to this comment',
    example: 10,
  })
  repliesCount: number;

  @ApiProperty({
    description: 'Whether the current user has liked this comment',
    example: true,
  })
  isLikedByCurrentUser: boolean;

  @ApiProperty({
    description: 'Whether the current user has disliked this comment',
    example: false,
  })
  isDislikedByCurrentUser: boolean;

  @ApiProperty({
    description: 'Comment creation date',
    example: '2024-01-15T10:00:00Z',
  })
  createdAt: Date;

  @ApiProperty({
    description: 'Comment last update date',
    example: '2024-01-15T10:00:00Z',
  })
  updatedAt: Date;

  @ApiProperty({
    description: 'User information',
    type: UserInfoDto,
  })
  userInfo: UserInfoDto;

  @ApiProperty({
    description: 'Comment replies',
    type: [CommentReplyResponseDto],
  })
  replies?: CommentReplyResponseDto[];
}

export class CommentsResponseDto {
  @ApiProperty({
    description: 'List of comments',
    type: [CourseCommentResponseDto],
  })
  comments: CourseCommentResponseDto[];

  @ApiProperty({
    description: 'Total number of comments',
    example: 10,
  })
  total: number;

  @ApiProperty({
    description: 'Current page',
    example: 1,
  })
  page: number;

  @ApiProperty({
    description: 'Comments per page',
    example: 10,
  })
  limit: number;

  @ApiProperty({
    description: 'Total number of pages',
    example: 1,
  })
  totalPages: number;
}
