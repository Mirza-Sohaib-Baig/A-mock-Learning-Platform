import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Request,
  UseGuards,
  HttpCode,
  HttpStatus,
  HttpException,
  UseInterceptors,
  UploadedFile,
  Res,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiConsumes,
  ApiBody,
} from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { PermissionsGuard } from '../../../common/guards/permissions.guard';
import { RequirePermissions } from '../../../common/decorators/permissions.decorator';
import {
  USER_PERMISSIONS,
  COURSE_PERMISSIONS,
} from '../../../common/constants/permissions.constants';
import { ProfileService } from '../services/profile.service';
import {
  CreateCareerObjectiveDto,
  UpdateCareerObjectiveDto,
} from '../dto/career-objective.dto';
import {
  CreateLearningGoalDto,
  UpdateLearningGoalDto,
} from '../dto/learning-goal.dto';
import {
  CreateEmploymentHistoryDto,
  UpdateEmploymentHistoryDto,
} from '../dto/employment-history.dto';
import {
  CreateProfileQuestionAnswerDto,
  UpdateProfileQuestionAnswerDto,
} from '../dto/profile-question.dto';
import { UpdateUserProfileDto } from '../dto/update-user-profile.dto';
import { UpdateProfileVisibilityDto } from '../dto/update-profile-visibility.dto';
import {
  UploadResumeDto,
  ResumeResponseDto,
  ResumeFileFilter,
} from '../dto/resume.dto';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ProfileImageResponseDto,
  BannerImageResponseDto,
  UserImagesResponseDto,
  ProfileImageFileFilter,
  BannerImageFileFilter,
} from '../dto/profile-image.dto';
import { Response } from 'express';

@ApiTags('Learner Profile')
@Controller('profile')
@UseGuards(JwtAuthGuard, PermissionsGuard)
@RequirePermissions(
  USER_PERMISSIONS.PROFILE_VIEW,
  USER_PERMISSIONS.PROFILE_EDIT,
  COURSE_PERMISSIONS.COURSE_VIEW,
)
@ApiBearerAuth()
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  // ===== PROFILE QUESTIONS & ANSWERS =====

  @Get('questions')
  @ApiOperation({ summary: 'Get all active profile questions for students' })
  @ApiResponse({
    status: 200,
    description: 'Profile questions retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getProfileQuestions() {
    return this.profileService.getProfileQuestions();
  }

  @Get('questions/answers')
  @ApiOperation({ summary: "Get user's answers to profile questions" })
  @ApiResponse({
    status: 200,
    description: 'Profile answers retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getUserProfileAnswers(@Request() req) {
    return this.profileService.getUserProfileAnswers(req.user.userId);
  }

  @Post('questions/answer')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Answer a profile question' })
  @ApiResponse({
    status: 201,
    description: 'Profile question answered successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async answerProfileQuestion(
    @Request() req,
    @Body() createAnswerDto: CreateProfileQuestionAnswerDto,
  ) {
    return this.profileService.answerProfileQuestion(
      req.user.userId,
      createAnswerDto,
    );
  }

  @Put('questions/answer/:answerId')
  @ApiOperation({ summary: "Update user's answer to a profile question" })
  @ApiResponse({
    status: 200,
    description: 'Profile answer updated successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Profile answer not found' })
  async updateProfileAnswer(
    @Request() req,
    @Param('answerId') answerId: string,
    @Body() updateAnswerDto: UpdateProfileQuestionAnswerDto,
  ) {
    return this.profileService.updateProfileAnswer(
      req.user.userId,
      answerId,
      updateAnswerDto,
    );
  }

  // ===== BASIC PROFILE =====

  @Get()
  @ApiOperation({ summary: "Get user's basic profile" })
  @ApiResponse({ status: 200, description: 'Profile retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Profile not found' })
  async getUserProfile(@Request() req) {
    return this.profileService.getUserProfile(req.user.userId);
  }

  @Put()
  @ApiOperation({ summary: "Update user's basic profile" })
  @ApiResponse({ status: 200, description: 'Profile updated successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async updateUserProfile(
    @Request() req,
    @Body() updateProfileDto: UpdateUserProfileDto,
  ) {
    return this.profileService.updateUserProfile(
      req.user.userId,
      updateProfileDto,
    );
  }

  // ===== PROFILE VISIBILITY SETTINGS =====

  @Put('visibility')
  @ApiOperation({
    summary: 'Update profile visibility settings',
    description:
      'Update which sections of your profile are visible to other users',
  })
  @ApiResponse({
    status: 200,
    description: 'Profile visibility settings updated successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async updateProfileVisibility(
    @Request() req,
    @Body() visibilityDto: UpdateProfileVisibilityDto,
  ) {
    return this.profileService.updateProfileVisibility(
      req.user.userId,
      visibilityDto,
    );
  }

  @Get('user/:userId')
  @ApiOperation({
    summary: "Get another user's public profile",
    description:
      "Get another user's profile with visibility filtering applied. Only visible sections will be returned.",
  })
  @ApiResponse({
    status: 200,
    description: 'Public profile retrieved successfully',
  })
  @ApiResponse({ status: 404, description: 'User profile not found' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getPublicUserProfile(
    @Request() req,
    @Param('userId') targetUserId: string,
  ) {
    return this.profileService.getPublicUserProfile(
      targetUserId,
      req.user.userId,
    );
  }

  @Get('visibility/:userId/:section')
  @ApiOperation({
    summary: 'Check if a profile section is visible',
    description:
      "Check if a specific section of another user's profile is visible to you",
  })
  @ApiResponse({
    status: 200,
    description: 'Visibility status retrieved successfully',
  })
  @ApiResponse({ status: 400, description: 'Invalid section name' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async checkSectionVisibility(
    @Request() req,
    @Param('userId') targetUserId: string,
    @Param('section')
    section:
      | 'profileInformation'
      | 'bio'
      | 'skillsInterests'
      | 'learningGoals'
      | 'employmentHistory',
  ) {
    const isVisible = await this.profileService.isProfileSectionVisible(
      targetUserId,
      section,
      req.user.userId,
    );

    return {
      section,
      targetUserId,
      isVisible,
    };
  }

  // ===== CAREER OBJECTIVES =====

  @Get('career-objectives')
  @ApiOperation({ summary: "Get user's career objectives" })
  @ApiResponse({
    status: 200,
    description: 'Career objectives retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getCareerObjectives(@Request() req) {
    return this.profileService.getCareerObjectives(req.user.userId);
  }

  @Post('career-objectives')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new career objective' })
  @ApiResponse({
    status: 201,
    description: 'Career objective created successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createCareerObjective(
    @Request() req,
    @Body() createDto: CreateCareerObjectiveDto,
  ) {
    return this.profileService.createCareerObjective(
      req.user.userId,
      createDto,
    );
  }

  @Put('career-objectives/:objectiveId')
  @ApiOperation({ summary: 'Update a career objective' })
  @ApiResponse({
    status: 200,
    description: 'Career objective updated successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Career objective not found' })
  async updateCareerObjective(
    @Request() req,
    @Param('objectiveId') objectiveId: string,
    @Body() updateDto: UpdateCareerObjectiveDto,
  ) {
    return this.profileService.updateCareerObjective(
      req.user.userId,
      objectiveId,
      updateDto,
    );
  }

  @Delete('career-objectives/:objectiveId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a career objective' })
  @ApiResponse({
    status: 204,
    description: 'Career objective deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Career objective not found' })
  async deleteCareerObjective(
    @Request() req,
    @Param('objectiveId') objectiveId: string,
  ) {
    await this.profileService.deleteCareerObjective(
      req.user.userId,
      objectiveId,
    );
  }

  // ===== LEARNING GOALS =====

  @Get('learning-goals')
  @ApiOperation({ summary: "Get user's learning goals" })
  @ApiResponse({
    status: 200,
    description: 'Learning goals retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getLearningGoals(@Request() req) {
    return this.profileService.getLearningGoals(req.user.userId);
  }

  @Post('learning-goals')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new learning goal' })
  @ApiResponse({
    status: 201,
    description: 'Learning goal created successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createLearningGoal(
    @Request() req,
    @Body() createDto: CreateLearningGoalDto,
  ) {
    return this.profileService.createLearningGoal(req.user.userId, createDto);
  }

  @Put('learning-goals/:goalId')
  @ApiOperation({ summary: 'Update a learning goal' })
  @ApiResponse({
    status: 200,
    description: 'Learning goal updated successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Learning goal not found' })
  async updateLearningGoal(
    @Request() req,
    @Param('goalId') goalId: string,
    @Body() updateDto: UpdateLearningGoalDto,
  ) {
    return this.profileService.updateLearningGoal(
      req.user.userId,
      goalId,
      updateDto,
    );
  }

  @Delete('learning-goals/:goalId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a learning goal' })
  @ApiResponse({
    status: 204,
    description: 'Learning goal deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Learning goal not found' })
  async deleteLearningGoal(@Request() req, @Param('goalId') goalId: string) {
    await this.profileService.deleteLearningGoal(req.user.userId, goalId);
  }

  @Get('learning-goals/user/:userId')
  @ApiOperation({
    summary: "Get another user's learning goals with visibility filtering",
    description:
      'Get learning goals for a specific user. Only returns goals if the user has made them visible to others.',
  })
  @ApiResponse({
    status: 200,
    description:
      'Learning goals retrieved successfully (may be empty if not visible)',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'User not found' })
  async getUserLearningGoals(
    @Request() req,
    @Param('userId') targetUserId: string,
  ) {
    return this.profileService.getLearningGoalsForUser(
      targetUserId,
      req.user.userId,
    );
  }

  // ===== EMPLOYMENT HISTORY =====

  @Get('employment-history')
  @ApiOperation({ summary: "Get user's employment history" })
  @ApiResponse({
    status: 200,
    description: 'Employment history retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getEmploymentHistory(@Request() req) {
    return this.profileService.getEmploymentHistory(req.user.userId);
  }

  @Post('employment-history')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new employment history entry' })
  @ApiResponse({
    status: 201,
    description: 'Employment history created successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createEmploymentHistory(
    @Request() req,
    @Body() createDto: CreateEmploymentHistoryDto,
  ) {
    return this.profileService.createEmploymentHistory(
      req.user.userId,
      createDto,
    );
  }

  @Put('employment-history/:employmentId')
  @ApiOperation({ summary: 'Update an employment history entry' })
  @ApiResponse({
    status: 200,
    description: 'Employment history updated successfully',
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Employment history not found' })
  async updateEmploymentHistory(
    @Request() req,
    @Param('employmentId') employmentId: string,
    @Body() updateDto: UpdateEmploymentHistoryDto,
  ) {
    return this.profileService.updateEmploymentHistory(
      req.user.userId,
      employmentId,
      updateDto,
    );
  }

  @Delete('employment-history/:employmentId')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an employment history entry' })
  @ApiResponse({
    status: 204,
    description: 'Employment history deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Employment history not found' })
  async deleteEmploymentHistory(
    @Request() req,
    @Param('employmentId') employmentId: string,
  ) {
    await this.profileService.deleteEmploymentHistory(
      req.user.userId,
      employmentId,
    );
  }

  // ===== PROFILE COMPLETION =====

  @Get('completion')
  @ApiOperation({ summary: "Get user's profile completion data" })
  @ApiResponse({
    status: 200,
    description: 'Profile completion data retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getProfileCompletion(@Request() req) {
    return this.profileService.getProfileCompletion(req.user.userId);
  }

  @Get('complete')
  @ApiOperation({ summary: 'Get complete profile summary for student' })
  @ApiResponse({
    status: 200,
    description: 'Complete profile retrieved successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getCompleteProfile(@Request() req) {
    return this.profileService.getCompleteProfile(req.user.userId);
  }

  // ===== RESUME MANAGEMENT =====

  @Post('resume/upload')
  @UseInterceptors(
    FileInterceptor('file', {
      fileFilter: ResumeFileFilter,
      limits: {
        fileSize: 1024 * 1024 * 5, // 5MB
      },
    }),
  )
  @ApiOperation({ summary: 'Upload a resume file' })
  @ApiConsumes('multipart/form-data')
  @ApiBody({ type: UploadResumeDto })
  @ApiResponse({
    status: 201,
    description: 'Resume uploaded successfully',
    type: ResumeResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async uploadResume(
    @Request() req,
    @UploadedFile() file: Express.Multer.File,
    @Body() uploadDto: UploadResumeDto,
  ) {
    return this.profileService.uploadResume(req.user.userId, file, uploadDto);
  }

  @Get('resume')
  @ApiOperation({ summary: "Get user's resume" })
  @ApiResponse({
    status: 200,
    description: 'Resume retrieved successfully',
    type: ResumeResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Resume not found' })
  async getResume(@Request() req) {
    return this.profileService.getResume(req.user.userId);
  }

  @Delete('resume')
  @ApiOperation({ summary: "Delete user's resume" })
  @ApiResponse({ status: 204, description: 'Resume deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Resume not found' })
  async deleteResume(@Request() req) {
    await this.profileService.deleteResume(req.user.userId);
  }

  // ===== PROFILE IMAGE MANAGEMENT =====

  @Post('image/upload')
  @UseInterceptors(
    FileInterceptor('file', {
      fileFilter: ProfileImageFileFilter,
      limits: {
        fileSize: 1024 * 1024 * 2, // 2MB
      },
    }),
  )
  @ApiOperation({ summary: 'Upload a profile image' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({
    status: 201,
    description: 'Profile image uploaded successfully',
    type: ProfileImageResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async uploadProfileImage(
    @Request() req,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.profileService.uploadProfileImage(req.user.userId, file);
  }

  @Get('image')
  @ApiOperation({ summary: "Get user's profile image" })
  @ApiResponse({
    status: 200,
    description: 'Profile image retrieved successfully',
    type: ProfileImageResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Profile image not found' })
  async getProfileImage(@Request() req) {
    return this.profileService.getProfileImage(req.user.userId);
  }

  @Delete('image')
  @ApiOperation({ summary: "Delete user's profile image" })
  @ApiResponse({
    status: 204,
    description: 'Profile image deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Profile image not found' })
  async deleteProfileImage(@Request() req) {
    await this.profileService.deleteProfileImage(req.user.userId);
  }

  // ===== BANNER IMAGE MANAGEMENT =====

  @Post('banner/upload')
  @UseInterceptors(
    FileInterceptor('file', {
      fileFilter: BannerImageFileFilter,
      limits: {
        fileSize: 1024 * 1024 * 5, // 5MB
      },
    }),
  )
  @ApiOperation({ summary: 'Upload a banner image' })
  @ApiConsumes('multipart/form-data')
  @ApiResponse({
    status: 201,
    description: 'Banner image uploaded successfully',
    type: BannerImageResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async uploadBannerImage(
    @Request() req,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.profileService.uploadBannerImage(req.user.userId, file);
  }

  @Get('banner')
  @ApiOperation({ summary: "Get user's banner image" })
  @ApiResponse({
    status: 200,
    description: 'Banner image retrieved successfully',
    type: BannerImageResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Banner image not found' })
  async getBannerImage(@Request() req) {
    return this.profileService.getBannerImage(req.user.userId);
  }

  @Delete('banner')
  @ApiOperation({ summary: "Delete user's banner image" })
  @ApiResponse({
    status: 204,
    description: 'Banner image deleted successfully',
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Banner image not found' })
  async deleteBannerImage(@Request() req) {
    await this.profileService.deleteBannerImage(req.user.userId);
  }

  // ===== USER IMAGES MANAGEMENT =====

  @Get('images')
  @ApiOperation({ summary: 'Get all user images (profile and banner)' })
  @ApiResponse({
    status: 200,
    description: 'User images retrieved successfully',
    type: UserImagesResponseDto,
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getUserImages(@Request() req) {
    return this.profileService.getUserImages(req.user.userId);
  }

  // ===== ACCOUNT DATA EXPORT =====

  @Get('download-data')
  @ApiOperation({ summary: 'Download user account data as PDF (Base64)' })
  @ApiResponse({
    status: 200,
    description: 'Account data PDF as base64 string',
    schema: {
      type: 'object',
      properties: {
        pdfBase64: {
          type: 'string',
          description: 'Base64 encoded PDF file',
        },
        filename: {
          type: 'string',
          description: 'Suggested filename for download',
        },
      },
    },
  })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({
    status: 500,
    description: 'Internal server error during PDF generation',
  })
  async downloadAccountData(@Request() req) {
    try {
      const pdfBuffer = await this.profileService.downloadAccountData(
        req.user.userId,
      );

      // Convert buffer to base64
      const pdfBase64 = pdfBuffer.toString('base64');
      const filename = `account-data-${req.user.username}-${new Date().toISOString().split('T')[0]}.pdf`;

      // Return JSON response with base64 string
      return {
        pdfBase64,
        filename,
      };
    } catch (error) {
      console.error('Error generating account data PDF:', error);
      throw new HttpException(
        {
          error: 'Failed to generate account data PDF',
          message: error.message,
        },
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }
}
