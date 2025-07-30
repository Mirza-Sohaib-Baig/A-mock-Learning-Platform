import { Injectable } from '@nestjs/common';
import { CreateQuestionLibraryDto } from './dto/create-question-library.dto';
import { UpdateQuestionLibraryDto } from './dto/update-question-library.dto';

@Injectable()
export class QuestionLibraryService {
  create(createQuestionLibraryDto: CreateQuestionLibraryDto) {
    return 'This action adds a new questionLibrary';
  }

  findAll() {
    return `This action returns all questionLibrary`;
  }

  findOne(id: number) {
    return `This action returns a #${id} questionLibrary`;
  }

  update(id: number, updateQuestionLibraryDto: UpdateQuestionLibraryDto) {
    return `This action updates a #${id} questionLibrary`;
  }

  remove(id: number) {
    return `This action removes a #${id} questionLibrary`;
  }
}
