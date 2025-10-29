import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Body,
  Query,
  UseGuards,
  Request,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
  ApiQuery,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { CourseCommentsService } from '../services/course-comments.service';
import { ReactionType } from '../entities/comment-like.entity';
import { CreateCommentDto } from '../dto/create-comment.dto';
import { CreateReplyDto } from '../dto/create-reply.dto';
import { UpdateCommentDto } from '../dto/update-comment.dto';
import { UpdateReplyDto } from '../dto/update-reply.dto';
import { CommentsQueryDto } from '../dto/comments-query.dto';
import {
  CourseCommentResponseDto,
  CommentReplyResponseDto,
  CommentsResponseDto,
} from '../dto/comment-response.dto';

interface AuthenticatedRequest extends Request {
  user: {
    userId: string;
    email: string;
  };
}

@ApiTags('Course Comments')
@Controller('courses/comments')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class CourseCommentsController {
  constructor(private readonly commentsService: CourseCommentsService) {}

  @Get(':courseId/comments')
  @ApiOperation({ summary: 'Get comments for a course' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiResponse({
    status: 200,
    description: 'Comments retrieved successfully',
    type: CommentsResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Course not found' })
  async getComments(
    @Param('courseId') courseId: string,
    @Request() req: AuthenticatedRequest,
    @Query() query: CommentsQueryDto,
  ): Promise<CommentsResponseDto> {
    return this.commentsService.getCommentsForCourse(
      courseId,
      req.user.userId,
      query,
    );
  }

  @Post(':courseId/comments')
  @ApiOperation({ summary: 'Create a comment on a course' })
  @ApiParam({ name: 'courseId', description: 'Course ID' })
  @ApiResponse({
    status: 201,
    description: 'Comment created successfully',
    type: CourseCommentResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid comment data' })
  @ApiResponse({ status: 404, description: 'Course not found' })
  async createComment(
    @Param('courseId') courseId: string,
    @Request() req: AuthenticatedRequest,
    @Body() createCommentDto: CreateCommentDto,
  ): Promise<CourseCommentResponseDto> {
    return this.commentsService.createComment(
      courseId,
      req.user.userId,
      createCommentDto,
    );
  }

  @Put('comments/:commentId')
  @ApiOperation({ summary: 'Update a comment' })
  @ApiParam({ name: 'commentId', description: 'Comment ID' })
  @ApiResponse({
    status: 200,
    description: 'Comment updated successfully',
    type: CourseCommentResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid comment data' })
  @ApiResponse({
    status: 403,
    description: 'Not authorized to update this comment',
  })
  @ApiResponse({ status: 404, description: 'Comment not found' })
  async updateComment(
    @Param('commentId') commentId: string,
    @Request() req: AuthenticatedRequest,
    @Body() updateCommentDto: UpdateCommentDto,
  ): Promise<CourseCommentResponseDto> {
    return this.commentsService.updateComment(
      commentId,
      req.user.userId,
      updateCommentDto,
    );
  }

  @Delete('comments/:commentId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a comment' })
  @ApiParam({ name: 'commentId', description: 'Comment ID' })
  @ApiResponse({ status: 204, description: 'Comment deleted successfully' })
  @ApiResponse({
    status: 403,
    description: 'Not authorized to delete this comment',
  })
  @ApiResponse({ status: 404, description: 'Comment not found' })
  async deleteComment(
    @Param('commentId') commentId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<void> {
    return this.commentsService.deleteComment(commentId, req.user.userId);
  }

  @Post('comments/:commentId/like')
  @ApiOperation({ summary: 'Like a comment' })
  @ApiParam({ name: 'commentId', description: 'Comment ID' })
  @ApiResponse({
    status: 200,
    description: 'Comment liked/unliked successfully',
    schema: {
      type: 'object',
      properties: {
        isLiked: { type: 'boolean', example: true },
        isDisliked: { type: 'boolean', example: false },
        likesCount: { type: 'number', example: 5 },
        dislikesCount: { type: 'number', example: 1 },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Comment not found' })
  async likeComment(
    @Param('commentId') commentId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<{
    isLiked: boolean;
    isDisliked: boolean;
    likesCount: number;
    dislikesCount: number;
  }> {
    return this.commentsService.toggleCommentReaction(
      commentId,
      req.user.userId,
      ReactionType.LIKE,
    );
  }

  @Post('comments/:commentId/dislike')
  @ApiOperation({ summary: 'Dislike a comment' })
  @ApiParam({ name: 'commentId', description: 'Comment ID' })
  @ApiResponse({
    status: 200,
    description: 'Comment disliked/undisliked successfully',
    schema: {
      type: 'object',
      properties: {
        isLiked: { type: 'boolean', example: false },
        isDisliked: { type: 'boolean', example: true },
        likesCount: { type: 'number', example: 5 },
        dislikesCount: { type: 'number', example: 2 },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Comment not found' })
  async dislikeComment(
    @Param('commentId') commentId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<{
    isLiked: boolean;
    isDisliked: boolean;
    likesCount: number;
    dislikesCount: number;
  }> {
    return this.commentsService.toggleCommentReaction(
      commentId,
      req.user.userId,
      ReactionType.DISLIKE,
    );
  }

  @Post('comments/:commentId/replies')
  @ApiOperation({ summary: 'Create a reply to a comment' })
  @ApiParam({ name: 'commentId', description: 'Comment ID' })
  @ApiResponse({
    status: 201,
    description: 'Reply created successfully',
    type: CommentReplyResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid reply data' })
  @ApiResponse({ status: 404, description: 'Comment not found' })
  async createReply(
    @Param('commentId') commentId: string,
    @Request() req: AuthenticatedRequest,
    @Body() createReplyDto: CreateReplyDto,
  ): Promise<CommentReplyResponseDto> {
    return this.commentsService.createReply(
      commentId,
      req.user.userId,
      createReplyDto,
    );
  }

  @Get('comments/:commentId/replies')
  @ApiOperation({ summary: 'Get replies for a comment' })
  @ApiParam({ name: 'commentId', description: 'Comment ID' })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiResponse({
    status: 200,
    description: 'Replies retrieved successfully',
    schema: {
      type: 'object',
      properties: {
        replies: {
          type: 'array',
          items: { $ref: '#/components/schemas/CommentReplyResponseDto' },
        },
        total: { type: 'number', example: 25 },
        page: { type: 'number', example: 1 },
        limit: { type: 'number', example: 10 },
        totalPages: { type: 'number', example: 3 },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Comment not found' })
  async getReplies(
    @Param('commentId') commentId: string,
    @Request() req: AuthenticatedRequest,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 10,
  ): Promise<{
    replies: CommentReplyResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    return this.commentsService.getRepliesForComment(
      commentId,
      req.user.userId,
      page,
      limit,
    );
  }

  @Put('replies/:replyId')
  @ApiOperation({ summary: 'Update a reply' })
  @ApiParam({ name: 'replyId', description: 'Reply ID' })
  @ApiResponse({
    status: 200,
    description: 'Reply updated successfully',
    type: CommentReplyResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid reply data' })
  @ApiResponse({
    status: 403,
    description: 'Not authorized to update this reply',
  })
  @ApiResponse({ status: 404, description: 'Reply not found' })
  async updateReply(
    @Param('replyId') replyId: string,
    @Request() req: AuthenticatedRequest,
    @Body() updateReplyDto: UpdateReplyDto,
  ): Promise<CommentReplyResponseDto> {
    return this.commentsService.updateReply(
      replyId,
      req.user.userId,
      updateReplyDto,
    );
  }

  @Delete('replies/:replyId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a reply' })
  @ApiParam({ name: 'replyId', description: 'Reply ID' })
  @ApiResponse({ status: 204, description: 'Reply deleted successfully' })
  @ApiResponse({
    status: 403,
    description: 'Not authorized to delete this reply',
  })
  @ApiResponse({ status: 404, description: 'Reply not found' })
  async deleteReply(
    @Param('replyId') replyId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<void> {
    return this.commentsService.deleteReply(replyId, req.user.userId);
  }

  @Post('replies/:replyId/like')
  @ApiOperation({ summary: 'Like a reply' })
  @ApiParam({ name: 'replyId', description: 'Reply ID' })
  @ApiResponse({
    status: 200,
    description: 'Reply liked/unliked successfully',
    schema: {
      type: 'object',
      properties: {
        isLiked: { type: 'boolean', example: true },
        isDisliked: { type: 'boolean', example: false },
        likesCount: { type: 'number', example: 3 },
        dislikesCount: { type: 'number', example: 0 },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Reply not found' })
  async likeReply(
    @Param('replyId') replyId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<{
    isLiked: boolean;
    isDisliked: boolean;
    likesCount: number;
    dislikesCount: number;
  }> {
    return this.commentsService.toggleReplyReaction(
      replyId,
      req.user.userId,
      ReactionType.LIKE,
    );
  }

  @Post('replies/:replyId/dislike')
  @ApiOperation({ summary: 'Dislike a reply' })
  @ApiParam({ name: 'replyId', description: 'Reply ID' })
  @ApiResponse({
    status: 200,
    description: 'Reply disliked/undisliked successfully',
    schema: {
      type: 'object',
      properties: {
        isLiked: { type: 'boolean', example: false },
        isDisliked: { type: 'boolean', example: true },
        likesCount: { type: 'number', example: 3 },
        dislikesCount: { type: 'number', example: 1 },
      },
    },
  })
  @ApiResponse({ status: 404, description: 'Reply not found' })
  async dislikeReply(
    @Param('replyId') replyId: string,
    @Request() req: AuthenticatedRequest,
  ): Promise<{
    isLiked: boolean;
    isDisliked: boolean;
    likesCount: number;
    dislikesCount: number;
  }> {
    return this.commentsService.toggleReplyReaction(
      replyId,
      req.user.userId,
      ReactionType.DISLIKE,
    );
  }
}
