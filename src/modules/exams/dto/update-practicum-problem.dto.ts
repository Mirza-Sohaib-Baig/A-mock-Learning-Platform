import { ApiProperty } from '@nestjs/swagger';
import {
  IsString,
  IsNotEmpty,
  IsArray,
  IsOptional,
} from 'class-validator';

export class UpdatePracticumProblemDto {
  @ApiProperty({
    description: 'Problem title',
    example: 'Build a Functional Tic Tac Toe Game Engine',
  })
  @IsString()
  @IsNotEmpty()
  title: string;

  @ApiProperty({
    description: 'Problem description',
    example: 'You are tasked with implementing the core game logic for a classic 3x3 Tic Tac Toe game...',
  })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({
    description: 'Functional requirements list',
    example: [
      'Initialize an empty 3x3 board',
      'Alternate between Player X and Player O',
      'Accept input as a coordinate pair (row, column) for moves',
      'Validate moves: Reject moves to already occupied cells',
      'Validate moves: Reject out-of-bound moves',
      'Display the current state of the board after each move',
      'Detect and declare a winner if a player aligns three of their marks',
      'Detect and declare a draw if all cells are filled with no winner'
    ],
    type: [String],
  })
  @IsArray()
  @IsString({ each: true })
  functionalRequirements: string[];

  @ApiProperty({
    description: 'Input format description',
    example: 'The game accepts a pair of integers for each turn:\nExample:\nEnter your move (row and column): 12\n(Meaning row 1, column 2)\nThe first player is always X.',
  })
  @IsString()
  @IsNotEmpty()
  inputFormat: string;

  @ApiProperty({
    description: 'Output format description',
    example: 'Display the board state after each move and declare winner/draw when appropriate',
  })
  @IsString()
  @IsNotEmpty()
  outputFormat: string;

  @ApiProperty({
    description: 'Test cases for validation',
    example: [
      {
        input: '12',
        expectedOutput: 'Board with X at position (1,2)'
      }
    ],
    required: false,
  })
  @IsArray()
  @IsOptional()
  testCases?: Array<{
    input: string;
    expectedOutput: string;
  }>;
} 