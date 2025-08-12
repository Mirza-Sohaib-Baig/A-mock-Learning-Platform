import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  UseGuards,
  Request,
  HttpStatus,
  HttpCode,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { RolesGuard } from '../../../common/guards/roles.guard';
import { Roles } from '../../../common/decorators/roles.decorator';
import { Role } from '../../../common/enums/role.enum';
import { ProfileService } from '../services/profile.service';
import { UpdateUserProfileDto } from '../dto/update-profile-completion.dto';
import { CreateProfileQuestionAnswerDto, UpdateProfileQuestionAnswerDto } from '../dto/profile-question.dto';
import { CreateCareerObjectiveDto, UpdateCareerObjectiveDto } from '../dto/career-objective.dto';
import { CreateLearningGoalDto, UpdateLearningGoalDto } from '../dto/learning-goal.dto';
import { CreateEmploymentHistoryDto, UpdateEmploymentHistoryDto } from '../dto/employment-history.dto';
import { CreateCertificateDto, UpdateCertificateDto } from '../dto/certificate.dto';

@ApiTags('Learner Profile')
@Controller('profile')
@UseGuards(JwtAuthGuard, RolesGuard)
@ApiBearerAuth()
export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  // ===== PROFILE QUESTIONS & ANSWERS =====

  @Get('questions')
  @Roles(Role.Learner)
  @ApiOperation({ summary: 'Get all active profile questions for students' })
  @ApiResponse({ status: 200, description: 'Profile questions retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getProfileQuestions() {
    return this.profileService.getProfileQuestions();
  }

  @Get('questions/answers')
  @Roles(Role.Learner)
  @ApiOperation({ summary: 'Get user\'s answers to profile questions' })
  @ApiResponse({ status: 200, description: 'Profile answers retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getUserProfileAnswers(@Request() req) {
    return this.profileService.getUserProfileAnswers(req.user.userId);
  }

  @Post('questions/answer')
  @Roles(Role.Learner)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Answer a profile question' })
  @ApiResponse({ status: 201, description: 'Profile question answered successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async answerProfileQuestion(
    @Request() req,
    @Body() createAnswerDto: CreateProfileQuestionAnswerDto
  ) {
    return this.profileService.answerProfileQuestion(req.user.userId, createAnswerDto);
  }

  @Put('questions/answer/:answerId')
  @Roles(Role.Learner)
  @ApiOperation({ summary: 'Update user\'s answer to a profile question' })
  @ApiResponse({ status: 200, description: 'Profile answer updated successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Profile answer not found' })
  async updateProfileAnswer(
    @Request() req,
    @Param('answerId') answerId: string,
    @Body() updateAnswerDto: UpdateProfileQuestionAnswerDto
  ) {
    return this.profileService.updateProfileAnswer(req.user.userId, answerId, updateAnswerDto);
  }

  // ===== BASIC PROFILE =====

  @Get()
  @Roles(Role.Learner)
  @ApiOperation({ summary: 'Get user\'s basic profile' })
  @ApiResponse({ status: 200, description: 'Profile retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Profile not found' })
  async getUserProfile(@Request() req) {
    return this.profileService.getUserProfile(req.user.userId);
  }

  @Put()
  @Roles(Role.Learner)
  @ApiOperation({ summary: 'Update user\'s basic profile' })
  @ApiResponse({ status: 200, description: 'Profile updated successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async updateUserProfile(
    @Request() req,
    @Body() updateProfileDto: UpdateUserProfileDto
  ) {
    return this.profileService.updateUserProfile(req.user.userId, updateProfileDto);
  }

  // ===== CAREER OBJECTIVES =====

  @Get('career-objectives')
  @Roles(Role.Learner)
  @ApiOperation({ summary: 'Get user\'s career objectives' })
  @ApiResponse({ status: 200, description: 'Career objectives retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getCareerObjectives(@Request() req) {
    return this.profileService.getCareerObjectives(req.user.userId);
  }

  @Post('career-objectives')
  @Roles(Role.Learner)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new career objective' })
  @ApiResponse({ status: 201, description: 'Career objective created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createCareerObjective(
    @Request() req,
    @Body() createDto: CreateCareerObjectiveDto
  ) {
    return this.profileService.createCareerObjective(req.user.userId, createDto);
  }

  @Put('career-objectives/:objectiveId')
  @Roles(Role.Learner)
  @ApiOperation({ summary: 'Update a career objective' })
  @ApiResponse({ status: 200, description: 'Career objective updated successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Career objective not found' })
  async updateCareerObjective(
    @Request() req,
    @Param('objectiveId') objectiveId: string,
    @Body() updateDto: UpdateCareerObjectiveDto
  ) {
    return this.profileService.updateCareerObjective(req.user.userId, objectiveId, updateDto);
  }

  @Delete('career-objectives/:objectiveId')
  @Roles(Role.Learner)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a career objective' })
  @ApiResponse({ status: 204, description: 'Career objective deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Career objective not found' })
  async deleteCareerObjective(
    @Request() req,
    @Param('objectiveId') objectiveId: string
  ) {
    await this.profileService.deleteCareerObjective(req.user.userId, objectiveId);
  }

  // ===== LEARNING GOALS =====

  @Get('learning-goals')
  @Roles(Role.Learner)
  @ApiOperation({ summary: 'Get user\'s learning goals' })
  @ApiResponse({ status: 200, description: 'Learning goals retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getLearningGoals(@Request() req) {
    return this.profileService.getLearningGoals(req.user.userId);
  }

  @Post('learning-goals')
  @Roles(Role.Learner)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new learning goal' })
  @ApiResponse({ status: 201, description: 'Learning goal created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createLearningGoal(
    @Request() req,
    @Body() createDto: CreateLearningGoalDto
  ) {
    return this.profileService.createLearningGoal(req.user.userId, createDto);
  }

  @Put('learning-goals/:goalId')
  @Roles(Role.Learner)
  @ApiOperation({ summary: 'Update a learning goal' })
  @ApiResponse({ status: 200, description: 'Learning goal updated successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Learning goal not found' })
  async updateLearningGoal(
    @Request() req,
    @Param('goalId') goalId: string,
    @Body() updateDto: UpdateLearningGoalDto
  ) {
    return this.profileService.updateLearningGoal(req.user.userId, goalId, updateDto);
  }

  @Delete('learning-goals/:goalId')
  @Roles(Role.Learner)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a learning goal' })
  @ApiResponse({ status: 204, description: 'Learning goal deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Learning goal not found' })
  async deleteLearningGoal(
    @Request() req,
    @Param('goalId') goalId: string
  ) {
    await this.profileService.deleteLearningGoal(req.user.userId, goalId);
  }

  // ===== EMPLOYMENT HISTORY =====

  @Get('employment-history')
  @Roles(Role.Learner)
  @ApiOperation({ summary: 'Get user\'s employment history' })
  @ApiResponse({ status: 200, description: 'Employment history retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getEmploymentHistory(@Request() req) {
    return this.profileService.getEmploymentHistory(req.user.userId);
  }

  @Post('employment-history')
  @Roles(Role.Learner)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new employment history entry' })
  @ApiResponse({ status: 201, description: 'Employment history created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createEmploymentHistory(
    @Request() req,
    @Body() createDto: CreateEmploymentHistoryDto
  ) {
    return this.profileService.createEmploymentHistory(req.user.userId, createDto);
  }

  @Put('employment-history/:employmentId')
  @Roles(Role.Learner)
  @ApiOperation({ summary: 'Update an employment history entry' })
  @ApiResponse({ status: 200, description: 'Employment history updated successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Employment history not found' })
  async updateEmploymentHistory(
    @Request() req,
    @Param('employmentId') employmentId: string,
    @Body() updateDto: UpdateEmploymentHistoryDto
  ) {
    return this.profileService.updateEmploymentHistory(req.user.userId, employmentId, updateDto);
  }

  @Delete('employment-history/:employmentId')
  @Roles(Role.Learner)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete an employment history entry' })
  @ApiResponse({ status: 204, description: 'Employment history deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Employment history not found' })
  async deleteEmploymentHistory(
    @Request() req,
    @Param('employmentId') employmentId: string
  ) {
    await this.profileService.deleteEmploymentHistory(req.user.userId, employmentId);
  }

  // ===== CERTIFICATES =====

  @Get('certificates')
  @Roles(Role.Learner)
  @ApiOperation({ summary: 'Get user\'s certificates' })
  @ApiResponse({ status: 200, description: 'Certificates retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getCertificates(@Request() req) {
    return this.profileService.getCertificates(req.user.userId);
  }

  @Post('certificates')
  @Roles(Role.Learner)
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Create a new certificate' })
  @ApiResponse({ status: 201, description: 'Certificate created successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async createCertificate(
    @Request() req,
    @Body() createDto: CreateCertificateDto
  ) {
    return this.profileService.createCertificate(req.user.userId, createDto);
  }

  @Put('certificates/:certificateId')
  @Roles(Role.Learner)
  @ApiOperation({ summary: 'Update a certificate' })
  @ApiResponse({ status: 200, description: 'Certificate updated successfully' })
  @ApiResponse({ status: 400, description: 'Bad request' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Certificate not found' })
  async updateCertificate(
    @Request() req,
    @Param('certificateId') certificateId: string,
    @Body() updateDto: UpdateCertificateDto
  ) {
    return this.profileService.updateCertificate(req.user.userId, certificateId, updateDto);
  }

  @Delete('certificates/:certificateId')
  @Roles(Role.Learner)
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete a certificate' })
  @ApiResponse({ status: 204, description: 'Certificate deleted successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  @ApiResponse({ status: 404, description: 'Certificate not found' })
  async deleteCertificate(
    @Request() req,
    @Param('certificateId') certificateId: string
  ) {
    await this.profileService.deleteCertificate(req.user.userId, certificateId);
  }

  // ===== PROFILE COMPLETION =====

  @Get('completion')
  @Roles(Role.Learner)
  @ApiOperation({ summary: 'Get user\'s profile completion data' })
  @ApiResponse({ status: 200, description: 'Profile completion data retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getProfileCompletion(@Request() req) {
    return this.profileService.getProfileCompletion(req.user.userId);
  }

  @Get('complete')
  @Roles(Role.Learner)
  @ApiOperation({ summary: 'Get complete profile summary for student' })
  @ApiResponse({ status: 200, description: 'Complete profile retrieved successfully' })
  @ApiResponse({ status: 401, description: 'Unauthorized' })
  async getCompleteProfile(@Request() req) {
    return this.profileService.getCompleteProfile(req.user.userId);
  }
} 