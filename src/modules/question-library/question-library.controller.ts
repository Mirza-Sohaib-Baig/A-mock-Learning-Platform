import { Controller, Get, Post, Body, Patch, Param, Delete } from '@nestjs/common';
import { QuestionLibraryService } from './question-library.service';
import { CreateQuestionLibraryDto } from './dto/create-question-library.dto';
import { UpdateQuestionLibraryDto } from './dto/update-question-library.dto';

@Controller('question-library')
export class QuestionLibraryController {
  constructor(private readonly questionLibraryService: QuestionLibraryService) {}

  @Post()
  create(@Body() createQuestionLibraryDto: CreateQuestionLibraryDto) {
    return this.questionLibraryService.create(createQuestionLibraryDto);
  }

  @Get()
  findAll() {
    return this.questionLibraryService.findAll();
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.questionLibraryService.findOne(+id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() updateQuestionLibraryDto: UpdateQuestionLibraryDto) {
    return this.questionLibraryService.update(+id, updateQuestionLibraryDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.questionLibraryService.remove(+id);
  }
}
