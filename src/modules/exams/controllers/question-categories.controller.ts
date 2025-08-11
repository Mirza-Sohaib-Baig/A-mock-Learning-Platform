import { Controller, Get } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiBearerAuth } from '@nestjs/swagger';
import { JwtAuthGuard } from '../../../common/guards/jwt-auth.guard';
import { UseGuards } from '@nestjs/common';

@ApiTags('Question Categories')
@Controller('question-categories')
@UseGuards(JwtAuthGuard)
@ApiBearerAuth()
export class QuestionCategoriesController {
  
  @Get()
  @ApiOperation({ 
    summary: 'Get all question categories',
    description: 'Get list of all available question categories'
  })
  @ApiResponse({ status: 200, description: 'List of question categories' })
  async getQuestionCategories(): Promise<any> {
    const categories = [
      { key: 'GENERAL', value: 'general', label: 'General' },
      { key: 'SCIENCE', value: 'science', label: 'Science' },
      { key: 'MATHEMATICS', value: 'mathematics', label: 'Mathematics' },
      { key: 'PROGRAMMING', value: 'programming', label: 'Programming' },
      { key: 'LITERATURE', value: 'literature', label: 'Literature' },
      { key: 'HISTORY', value: 'history', label: 'History' },
      { key: 'GEOGRAPHY', value: 'geography', label: 'Geography' },
      { key: 'PHYSICS', value: 'physics', label: 'Physics' },
      { key: 'CHEMISTRY', value: 'chemistry', label: 'Chemistry' },
      { key: 'BIOLOGY', value: 'biology', label: 'Biology' },
      { key: 'COMPUTER_SCIENCE', value: 'computer_science', label: 'Computer Science' },
      { key: 'BUSINESS', value: 'business', label: 'Business' },
      { key: 'ECONOMICS', value: 'economics', label: 'Economics' },
      { key: 'PSYCHOLOGY', value: 'psychology', label: 'Psychology' },
      { key: 'SOCIOLOGY', value: 'sociology', label: 'Sociology' },
      { key: 'OTHER', value: 'other', label: 'Other' }
    ];

    return categories;
  }
} 