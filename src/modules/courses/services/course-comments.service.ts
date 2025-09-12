import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, SelectQueryBuilder } from 'typeorm';
import { CourseComment } from '../entities/course-comment.entity';
import { CommentReply } from '../entities/comment-reply.entity';
import {
  CommentLike,
  LikeableType,
  ReactionType,
} from '../entities/comment-like.entity';
import { Course } from '../entities/course.entity';
import { User } from '../../users/entities/user.entity';
import { CreateCommentDto } from '../dto/create-comment.dto';
import { CreateReplyDto } from '../dto/create-reply.dto';
import { UpdateCommentDto } from '../dto/update-comment.dto';
import { UpdateReplyDto } from '../dto/update-reply.dto';
import { CommentsQueryDto, CommentsSortBy } from '../dto/comments-query.dto';
import {
  CourseCommentResponseDto,
  CommentReplyResponseDto,
  CommentsResponseDto,
  UserInfoDto,
  ReplyToUserInfoDto,
} from '../dto/comment-response.dto';

@Injectable()
export class CourseCommentsService {
  constructor(
    @InjectRepository(CourseComment)
    private commentRepository: Repository<CourseComment>,
    @InjectRepository(CommentReply)
    private replyRepository: Repository<CommentReply>,
    @InjectRepository(CommentLike)
    private likeRepository: Repository<CommentLike>,
    @InjectRepository(Course)
    private courseRepository: Repository<Course>,
    @InjectRepository(User)
    private userRepository: Repository<User>,
  ) {}

  /**
   * Get comments for a course with pagination and filtering
   */
  async getCommentsForCourse(
    courseId: string,
    userId: string,
    query: CommentsQueryDto,
  ): Promise<CommentsResponseDto> {
    // Verify course exists
    const course = await this.courseRepository.findOne({
      where: { courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Build query
    const queryBuilder = this.createCommentsQuery(courseId, userId, query);

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination
    const { page = 1, limit = 10 } = query;
    const skip = (page - 1) * limit;

    queryBuilder.skip(skip).take(limit);

    // Execute query
    const comments = await queryBuilder.getMany();

    // Transform to response DTOs
    const commentDtos = await Promise.all(
      comments.map((comment) => this.transformCommentToDto(comment, userId)),
    );

    return {
      comments: commentDtos,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  /**
   * Create a new comment on a course
   */
  async createComment(
    courseId: string,
    userId: string,
    createCommentDto: CreateCommentDto,
  ): Promise<CourseCommentResponseDto> {
    // Verify course exists
    const course = await this.courseRepository.findOne({
      where: { courseId },
    });

    if (!course) {
      throw new NotFoundException('Course not found');
    }

    // Verify user exists
    const user = await this.userRepository.findOne({
      where: { userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Create comment
    const comment = this.commentRepository.create({
      courseId,
      userId,
      content: createCommentDto.content.trim(),
      metadata: createCommentDto.metadata,
    });

    const savedComment = await this.commentRepository.save(comment);

    // Load comment with relations for response
    const commentWithRelations = await this.commentRepository.findOne({
      where: { commentId: savedComment.commentId },
      relations: ['user'],
    });

    return this.transformCommentToDto(commentWithRelations!, userId);
  }

  /**
   * Update a comment
   */
  async updateComment(
    commentId: string,
    userId: string,
    updateCommentDto: UpdateCommentDto,
  ): Promise<CourseCommentResponseDto> {
    const comment = await this.commentRepository.findOne({
      where: { commentId, isActive: true },
      relations: ['user'],
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    if (comment.userId !== userId) {
      throw new ForbiddenException('You can only edit your own comments');
    }

    // Update comment
    comment.content = updateCommentDto.content.trim();
    comment.isEdited = true;
    comment.editedAt = new Date();
    if (updateCommentDto.metadata) {
      comment.metadata = { ...comment.metadata, ...updateCommentDto.metadata };
    }

    const updatedComment = await this.commentRepository.save(comment);

    return this.transformCommentToDto(updatedComment, userId);
  }

  /**
   * Delete a comment (soft delete)
   */
  async deleteComment(commentId: string, userId: string): Promise<void> {
    const comment = await this.commentRepository.findOne({
      where: { commentId, isActive: true },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    if (comment.userId !== userId) {
      throw new ForbiddenException('You can only delete your own comments');
    }

    // Soft delete the comment
    comment.isActive = false;
    await this.commentRepository.save(comment);

    // Soft delete all replies individually to trigger count updates
    const replies = await this.replyRepository.find({
      where: { commentId, isActive: true },
    });

    for (const reply of replies) {
      reply.isActive = false;
      await this.replyRepository.save(reply); // This triggers the database trigger
    }
  }

  /**
   * Create a reply to a comment
   */
  async createReply(
    commentId: string,
    userId: string,
    createReplyDto: CreateReplyDto,
  ): Promise<CommentReplyResponseDto> {
    // Verify comment exists and is active
    const comment = await this.commentRepository.findOne({
      where: { commentId, isActive: true },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    // Verify user exists
    const user = await this.userRepository.findOne({
      where: { userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    // If this is a nested reply, verify parent reply exists
    if (createReplyDto.parentReplyId) {
      const parentReply = await this.replyRepository.findOne({
        where: {
          replyId: createReplyDto.parentReplyId,
          commentId,
          isActive: true,
        },
      });

      if (!parentReply) {
        throw new NotFoundException('Parent reply not found');
      }
    }

    // If replyToUserId is provided, verify user exists
    if (createReplyDto.replyToUserId) {
      const replyToUser = await this.userRepository.findOne({
        where: { userId: createReplyDto.replyToUserId },
      });

      if (!replyToUser) {
        throw new NotFoundException('Reply to user not found');
      }
    }

    // Create reply
    const reply = this.replyRepository.create({
      commentId,
      userId,
      parentReplyId: createReplyDto.parentReplyId,
      replyToUserId: createReplyDto.replyToUserId,
      content: createReplyDto.content.trim(),
      metadata: createReplyDto.metadata,
    });

    const savedReply = await this.replyRepository.save(reply);

    // Load reply with relations for response
    const replyWithRelations = await this.replyRepository.findOne({
      where: { replyId: savedReply.replyId },
      relations: ['user', 'replyToUser'],
    });

    return this.transformReplyToDto(replyWithRelations!, userId);
  }

  /**
   * Update a reply
   */
  async updateReply(
    replyId: string,
    userId: string,
    updateReplyDto: UpdateReplyDto,
  ): Promise<CommentReplyResponseDto> {
    const reply = await this.replyRepository.findOne({
      where: { replyId, isActive: true },
      relations: ['user', 'replyToUser'],
    });

    if (!reply) {
      throw new NotFoundException('Reply not found');
    }

    if (reply.userId !== userId) {
      throw new ForbiddenException('You can only edit your own replies');
    }

    // Update reply
    reply.content = updateReplyDto.content.trim();
    reply.isEdited = true;
    reply.editedAt = new Date();
    if (updateReplyDto.metadata) {
      reply.metadata = { ...reply.metadata, ...updateReplyDto.metadata };
    }

    const updatedReply = await this.replyRepository.save(reply);

    return this.transformReplyToDto(updatedReply, userId);
  }

  /**
   * Delete a reply (soft delete)
   */
  async deleteReply(replyId: string, userId: string): Promise<void> {
    const reply = await this.replyRepository.findOne({
      where: { replyId, isActive: true },
    });

    if (!reply) {
      throw new NotFoundException('Reply not found');
    }

    if (reply.userId !== userId) {
      throw new ForbiddenException('You can only delete your own replies');
    }

    // Soft delete the reply - this will trigger the database trigger to update counts
    reply.isActive = false;
    await this.replyRepository.save(reply);

    // Also soft delete all nested replies recursively
    await this.softDeleteNestedReplies(replyId);
  }

  /**
   * React to a comment (like or dislike)
   */
  async toggleCommentReaction(
    commentId: string,
    userId: string,
    reactionType: ReactionType,
  ): Promise<{
    isLiked: boolean;
    isDisliked: boolean;
    likesCount: number;
    dislikesCount: number;
  }> {
    // Verify comment exists and is active
    const comment = await this.commentRepository.findOne({
      where: { commentId, isActive: true },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    // Check if user already has a reaction on this comment
    const existingReaction = await this.likeRepository.findOne({
      where: {
        userId,
        commentId,
        likeableType: LikeableType.COMMENT,
      },
    });

    if (existingReaction) {
      if (existingReaction.reactionType === reactionType) {
        // Same reaction - remove it (toggle off)
        await this.likeRepository.remove(existingReaction);
      } else {
        // Different reaction - update it
        existingReaction.reactionType = reactionType;
        await this.likeRepository.save(existingReaction);
      }
    } else {
      // No existing reaction - create new one
      const reaction = this.likeRepository.create({
        userId,
        commentId,
        likeableType: LikeableType.COMMENT,
        reactionType,
      });
      await this.likeRepository.save(reaction);
    }

    // Get updated comment with new counts
    const updatedComment = await this.commentRepository.findOne({
      where: { commentId },
    });

    // Check current user's reaction status
    const currentReaction = await this.likeRepository.findOne({
      where: {
        userId,
        commentId,
        likeableType: LikeableType.COMMENT,
      },
    });

    return {
      isLiked: currentReaction?.reactionType === ReactionType.LIKE || false,
      isDisliked:
        currentReaction?.reactionType === ReactionType.DISLIKE || false,
      likesCount: updatedComment?.likesCount || 0,
      dislikesCount: updatedComment?.dislikesCount || 0,
    };
  }

  /**
   * React to a reply (like or dislike)
   */
  async toggleReplyReaction(
    replyId: string,
    userId: string,
    reactionType: ReactionType,
  ): Promise<{
    isLiked: boolean;
    isDisliked: boolean;
    likesCount: number;
    dislikesCount: number;
  }> {
    // Verify reply exists and is active
    const reply = await this.replyRepository.findOne({
      where: { replyId, isActive: true },
    });

    if (!reply) {
      throw new NotFoundException('Reply not found');
    }

    // Check if user already has a reaction on this reply
    const existingReaction = await this.likeRepository.findOne({
      where: {
        userId,
        replyId,
        likeableType: LikeableType.REPLY,
      },
    });

    if (existingReaction) {
      if (existingReaction.reactionType === reactionType) {
        // Same reaction - remove it (toggle off)
        await this.likeRepository.remove(existingReaction);
      } else {
        // Different reaction - update it
        existingReaction.reactionType = reactionType;
        await this.likeRepository.save(existingReaction);
      }
    } else {
      // No existing reaction - create new one
      const reaction = this.likeRepository.create({
        userId,
        replyId,
        likeableType: LikeableType.REPLY,
        reactionType,
      });
      await this.likeRepository.save(reaction);
    }

    // Get updated reply with new counts
    const updatedReply = await this.replyRepository.findOne({
      where: { replyId },
    });

    // Check current user's reaction status
    const currentReaction = await this.likeRepository.findOne({
      where: {
        userId,
        replyId,
        likeableType: LikeableType.REPLY,
      },
    });

    return {
      isLiked: currentReaction?.reactionType === ReactionType.LIKE || false,
      isDisliked:
        currentReaction?.reactionType === ReactionType.DISLIKE || false,
      likesCount: updatedReply?.likesCount || 0,
      dislikesCount: updatedReply?.dislikesCount || 0,
    };
  }

  /**
   * Get replies for a comment with pagination
   */
  async getRepliesForComment(
    commentId: string,
    userId: string,
    page: number = 1,
    limit: number = 10,
  ): Promise<{
    replies: CommentReplyResponseDto[];
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  }> {
    // Verify comment exists
    const comment = await this.commentRepository.findOne({
      where: { commentId, isActive: true },
    });

    if (!comment) {
      throw new NotFoundException('Comment not found');
    }

    const queryBuilder = this.replyRepository
      .createQueryBuilder('reply')
      .leftJoinAndSelect('reply.user', 'user')
      .leftJoinAndSelect('reply.replyToUser', 'replyToUser')
      .where('reply.commentId = :commentId', { commentId })
      .andWhere('reply.isActive = :isActive', { isActive: true })
      .andWhere('reply.parentReplyId IS NULL') // Only top-level replies
      .orderBy('reply.createdAt', 'ASC');

    // Get total count
    const total = await queryBuilder.getCount();

    // Apply pagination
    const skip = (page - 1) * limit;
    queryBuilder.skip(skip).take(limit);

    // Execute query
    const replies = await queryBuilder.getMany();

    // Load nested replies for each reply
    const repliesWithNested = await Promise.all(
      replies.map(async (reply) => {
        const replyDto = await this.transformReplyToDto(reply, userId);

        // Load nested replies (only active ones)
        const nestedReplies = await this.replyRepository.find({
          where: {
            parentReplyId: reply.replyId,
            isActive: true,
          },
          relations: ['user', 'replyToUser'],
          order: { createdAt: 'ASC' },
        });

        replyDto.nestedReplies = await Promise.all(
          nestedReplies.map((nested) =>
            this.transformReplyToDto(nested, userId),
          ),
        );

        return replyDto;
      }),
    );

    return {
      replies: repliesWithNested,
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    };
  }

  // Private helper methods

  private createCommentsQuery(
    courseId: string,
    userId: string,
    query: CommentsQueryDto,
  ): SelectQueryBuilder<CourseComment> {
    const queryBuilder = this.commentRepository
      .createQueryBuilder('comment')
      .leftJoinAndSelect('comment.user', 'user')
      .where('comment.courseId = :courseId', { courseId })
      .andWhere('comment.isActive = :isActive', { isActive: true });

    // Apply search filter
    if (query.search) {
      queryBuilder.andWhere('comment.content ILIKE :search', {
        search: `%${query.search}%`,
      });
    }

    // Apply sorting
    switch (query.sortBy) {
      case CommentsSortBy.NEWEST:
        queryBuilder.orderBy('comment.createdAt', 'DESC');
        break;
      case CommentsSortBy.OLDEST:
        queryBuilder.orderBy('comment.createdAt', 'ASC');
        break;
      case CommentsSortBy.MOST_LIKED:
        queryBuilder.orderBy('comment.likesCount', 'DESC');
        queryBuilder.addOrderBy('comment.createdAt', 'DESC');
        break;
      case CommentsSortBy.MOST_RECENT:
      default:
        queryBuilder.orderBy('comment.updatedAt', 'DESC');
        break;
    }

    return queryBuilder;
  }

  private async transformCommentToDto(
    comment: CourseComment,
    currentUserId: string,
  ): Promise<CourseCommentResponseDto> {
    // Check current user's reaction on this comment
    const userReaction = await this.likeRepository.findOne({
      where: {
        userId: currentUserId,
        commentId: comment.commentId,
        likeableType: LikeableType.COMMENT,
      },
    });

    return {
      commentId: comment.commentId,
      courseId: comment.courseId,
      userId: comment.userId,
      content: comment.content,
      isActive: comment.isActive,
      isEdited: comment.isEdited,
      editedAt: comment.editedAt,
      likesCount: comment.likesCount,
      dislikesCount: comment.dislikesCount,
      repliesCount: comment.repliesCount,
      isLikedByCurrentUser:
        userReaction?.reactionType === ReactionType.LIKE || false,
      isDislikedByCurrentUser:
        userReaction?.reactionType === ReactionType.DISLIKE || false,
      createdAt: comment.createdAt,
      updatedAt: comment.updatedAt,
      userInfo: {
        firstName: comment.user.firstName,
        lastName: comment.user.lastName,
        imageUrl: comment.user.imageUrl,
      },
    };
  }

  private async transformReplyToDto(
    reply: CommentReply,
    currentUserId: string,
  ): Promise<CommentReplyResponseDto> {
    // Check current user's reaction on this reply
    const userReaction = await this.likeRepository.findOne({
      where: {
        userId: currentUserId,
        replyId: reply.replyId,
        likeableType: LikeableType.REPLY,
      },
    });

    return {
      replyId: reply.replyId,
      commentId: reply.commentId,
      userId: reply.userId,
      parentReplyId: reply.parentReplyId,
      replyToUserId: reply.replyToUserId,
      content: reply.content,
      isActive: reply.isActive,
      isEdited: reply.isEdited,
      editedAt: reply.editedAt,
      likesCount: reply.likesCount,
      dislikesCount: reply.dislikesCount,
      nestedRepliesCount: reply.nestedRepliesCount,
      isLikedByCurrentUser:
        userReaction?.reactionType === ReactionType.LIKE || false,
      isDislikedByCurrentUser:
        userReaction?.reactionType === ReactionType.DISLIKE || false,
      createdAt: reply.createdAt,
      updatedAt: reply.updatedAt,
      userInfo: {
        firstName: reply.user.firstName,
        lastName: reply.user.lastName,
        imageUrl: reply.user.imageUrl,
      },
      replyToUserInfo: reply.replyToUser
        ? {
            firstName: reply.replyToUser.firstName,
            lastName: reply.replyToUser.lastName,
          }
        : null,
    };
  }

  private async softDeleteNestedReplies(parentReplyId: string): Promise<void> {
    const nestedReplies = await this.replyRepository.find({
      where: { parentReplyId, isActive: true },
    });

    for (const nested of nestedReplies) {
      // Soft delete the nested reply - this will trigger the database trigger
      nested.isActive = false;
      await this.replyRepository.save(nested);

      // Recursively delete nested replies
      await this.softDeleteNestedReplies(nested.replyId);
    }
  }
}
