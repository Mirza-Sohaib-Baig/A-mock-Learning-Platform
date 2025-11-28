import {
  Injectable,
  Logger,
  BadRequestException,
  InternalServerErrorException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  GenerateQuestionsDto,
  QuestionSuggestionDto,
  QuestionType,
  DifficultyLevel,
  QuestionCategory,
} from '../dto/generate-questions.dto';

interface OpenAIMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

interface OpenAIResponse {
  choices: Array<{
    message: {
      content: string;
    };
  }>;
  usage: {
    total_tokens: number;
    prompt_tokens: number;
    completion_tokens: number;
  };
}

@Injectable()
export class AiService {
  private readonly logger = new Logger(AiService.name);
  private readonly openaiApiKey: string;
  private readonly openaiModel: string;
  private readonly openaiMaxTokens: number;
  private readonly openaiTemperature: number;
  private readonly requestTimeout: number;

  constructor(private readonly configService: ConfigService) {
    this.openaiApiKey = this.configService.get<string>('OPENAI_API_KEY') || '';
    this.openaiModel = this.configService.get<string>('OPENAI_MODEL', 'gpt-4');
    this.openaiMaxTokens = this.configService.get<number>(
      'OPENAI_MAX_TOKENS',
      2000,
    );
    this.openaiTemperature = this.configService.get<number>(
      'OPENAI_TEMPERATURE',
      0.7,
    );
    this.requestTimeout = this.configService.get<number>(
      'AI_REQUEST_TIMEOUT_MS',
      30000,
    );

    if (!this.openaiApiKey) {
      this.logger.error('OPENAI_API_KEY is not configured');
    }
  }

  async generateQuestions(
    dto: GenerateQuestionsDto,
    userId: string,
  ): Promise<QuestionSuggestionDto[]> {
    try {
      this.logger.log(
        `Generating ${dto.numberOfQuestions} questions for course: ${dto.courseName}`,
      );

      // Validate OpenAI configuration
      if (!this.openaiApiKey) {
        throw new InternalServerErrorException('OpenAI API is not configured');
      }

      // Generate the prompt
      const prompt = this.buildPrompt(dto);

      // Call OpenAI API
      const response = await this.callOpenAI(prompt);

      // Parse and validate the response
      const suggestions = this.parseOpenAIResponse(response, dto);

      // Log usage for monitoring
      this.logUsage(dto, userId, response.usage);

      this.logger.log(`Successfully generated ${suggestions.length} questions`);
      return suggestions;
    } catch (error) {
      this.logger.error(
        `Failed to generate questions: ${error.message}`,
        error.stack,
      );

      if (error.name === 'TimeoutError' || error.message.includes('timeout')) {
        throw new InternalServerErrorException(
          'Request timed out. Please try again.',
        );
      }

      if (error instanceof BadRequestException) {
        throw error;
      }

      throw new InternalServerErrorException(
        'Failed to generate questions. Please try again later.',
      );
    }
  }

  private buildPrompt(dto: GenerateQuestionsDto): string {
    const questionTypeInstructions = this.getQuestionTypeInstructions(
      dto.questionType,
    );
    const categoryText = dto.category ? ` in the ${dto.category} category` : '';

    return `Generate ${dto.numberOfQuestions} ${dto.difficulty} level ${dto.questionType} questions for the course "${dto.courseName}"${categoryText}.

${questionTypeInstructions}

Requirements:
- Questions should be relevant to the course content and learning objectives
- Questions should test understanding and application, not just memorization
- Include clear and concise explanations for correct answers
- Ensure questions are appropriate for the specified difficulty level
- Questions should be engaging and educational
- Avoid questions that are too specific to external resources not covered in the course

Format your response as a valid JSON array with the following structure:
[
  {
    "question": "Question text here",
    "options": {"A": "Option A", "B": "Option B", "C": "Option C", "D": "Option D"},
    "correctAnswer": "A",
    "explanation": "Explanation for why this is the correct answer",
    "difficulty": "${dto.difficulty}"${dto.category ? `,\n    "category": "${dto.category}"` : ''}
  },
  {
    "question": "Question with multiple correct answers",
    "options": {"A": "Option A", "B": "Option B", "C": "Option C", "D": "Option D"},
    "correctAnswer": ["B", "C"],
    "explanation": "Explanation for why these are the correct answers",
    "difficulty": "${dto.difficulty}"${dto.category ? `,\n    "category": "${dto.category}"` : ''}
  }
]

Note: For multiple choice questions, correctAnswer can be either a single string ("A") or an array of strings (["A", "B"]) depending on whether there are one or multiple correct answers.

Ensure the response is valid JSON and contains exactly ${dto.numberOfQuestions} questions.`;
  }

  private getQuestionTypeInstructions(questionType: QuestionType): string {
    switch (questionType) {
      case QuestionType.MULTIPLE_CHOICE:
        return 'Multiple choice questions should have exactly 4 options (A, B, C, D). You can have either one correct answer or multiple correct answers. When there are multiple correct answers, use an array format like ["A", "B"] for the correctAnswer field.';

      case QuestionType.TRUE_FALSE:
        return 'True/False questions should have clear, unambiguous statements that are either true or false.';

      case QuestionType.ESSAY:
        return 'Essay questions should require detailed explanations and critical thinking. Provide a comprehensive answer outline.';

      case QuestionType.SHORT_ANSWER:
        return 'Short answer questions should require brief but specific responses (1-2 sentences).';

      case QuestionType.MATCHING:
        return 'Matching questions should have clear pairs of related concepts. Provide both the items to match and the matching options.';

      case QuestionType.FILL_IN_THE_BLANK:
        return 'Fill-in-the-blank questions should have clear, unambiguous blanks with specific correct answers.';

      case QuestionType.NUMERICAL:
        return 'Numerical questions should have specific numerical answers. Include units if applicable.';

      default:
        return '';
    }
  }

  private async callOpenAI(prompt: string): Promise<OpenAIResponse> {
    const messages: OpenAIMessage[] = [
      {
        role: 'system',
        content:
          'You are an expert educational content creator specializing in creating high-quality assessment questions. Always respond with valid JSON format as requested.',
      },
      {
        role: 'user',
        content: prompt,
      },
    ];

    const requestBody = {
      model: this.openaiModel,
      messages,
      max_tokens: parseInt(this.openaiMaxTokens.toString()),
      temperature: parseFloat(this.openaiTemperature.toString()),
    };

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), this.requestTimeout);

    try {
      const response = await fetch(
        'https://api.openai.com/v1/chat/completions',
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${this.openaiApiKey}`,
          },
          body: JSON.stringify(requestBody),
          signal: controller.signal,
        },
      );

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        this.logger.error(
          `OpenAI API error: ${response.status} - ${errorData.error?.message || 'Unknown error'}`,
        );

        if (response.status === 429) {
          throw new BadRequestException(
            'Rate limit exceeded. Please try again later.',
          );
        }

        if (response.status === 401) {
          throw new InternalServerErrorException(
            'OpenAI API authentication failed',
          );
        }

        throw new InternalServerErrorException('OpenAI API request failed');
      }

      const data: OpenAIResponse = await response.json();
      return data;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error.name === 'AbortError') {
        throw new InternalServerErrorException('Request timed out');
      }

      throw error;
    }
  }

  private parseOpenAIResponse(
    response: OpenAIResponse,
    dto: GenerateQuestionsDto,
  ): QuestionSuggestionDto[] {
    try {
      const content = response.choices[0]?.message?.content;
      if (!content) {
        throw new Error('No content in OpenAI response');
      }

      // Parse JSON response
      let parsedContent;
      try {
        parsedContent = JSON.parse(content);
      } catch (parseError) {
        this.logger.error(
          'Failed to parse OpenAI response as JSON',
          parseError,
        );
        throw new Error('Invalid JSON response from OpenAI');
      }

      // Handle both array and object with suggestions key
      let suggestions: any[];
      if (Array.isArray(parsedContent)) {
        suggestions = parsedContent;
      } else if (
        parsedContent.suggestions &&
        Array.isArray(parsedContent.suggestions)
      ) {
        suggestions = parsedContent.suggestions;
      } else {
        throw new Error('Invalid response structure from OpenAI');
      }

      // Validate and transform suggestions
      const validatedSuggestions: QuestionSuggestionDto[] = suggestions.map(
        (suggestion, index) => {
          this.validateSuggestion(suggestion, index);
          return this.transformSuggestion(suggestion, dto);
        },
      );

      // Ensure we have the requested number of questions
      if (validatedSuggestions.length !== dto.numberOfQuestions) {
        this.logger.warn(
          `Generated ${validatedSuggestions.length} questions instead of requested ${dto.numberOfQuestions}`,
        );
      }

      return validatedSuggestions.slice(0, dto.numberOfQuestions);
    } catch (error) {
      this.logger.error('Failed to parse OpenAI response', error);
      throw new InternalServerErrorException('Failed to process AI response');
    }
  }

  private validateSuggestion(suggestion: any, index: number): void {
    const requiredFields = ['question', 'correctAnswer', 'explanation'];

    for (const field of requiredFields) {
      if (!suggestion[field]) {
        throw new Error(`Missing ${field} in suggestion ${index + 1}`);
      }
    }

    if (!suggestion.question.trim()) {
      throw new Error(`Empty question in suggestion ${index + 1}`);
    }

    // Validate correctAnswer - can be string or array
    if (typeof suggestion.correctAnswer === 'string') {
      if (!suggestion.correctAnswer.trim()) {
        throw new Error(`Empty correct answer in suggestion ${index + 1}`);
      }
    } else if (Array.isArray(suggestion.correctAnswer)) {
      if (suggestion.correctAnswer.length === 0) {
        throw new Error(
          `Empty correct answer array in suggestion ${index + 1}`,
        );
      }
      // Validate all array elements are non-empty strings
      for (const answer of suggestion.correctAnswer) {
        if (typeof answer !== 'string' || !answer.trim()) {
          throw new Error(
            `Invalid answer in correctAnswer array in suggestion ${index + 1}`,
          );
        }
      }
    } else {
      throw new Error(
        `Invalid correctAnswer format in suggestion ${index + 1} - must be string or array`,
      );
    }

    if (
      typeof suggestion.explanation !== 'string' ||
      !suggestion.explanation.trim()
    ) {
      throw new Error(`Invalid explanation in suggestion ${index + 1}`);
    }
  }

  private transformSuggestion(
    suggestion: any,
    dto: GenerateQuestionsDto,
  ): QuestionSuggestionDto {
    // Handle correctAnswer - can be string or array
    let correctAnswer: string | string[];
    if (typeof suggestion.correctAnswer === 'string') {
      correctAnswer = suggestion.correctAnswer.trim();
    } else if (Array.isArray(suggestion.correctAnswer)) {
      correctAnswer = suggestion.correctAnswer.map((answer: string) =>
        answer.trim(),
      );
    } else {
      correctAnswer = String(suggestion.correctAnswer).trim();
    }

    const result: QuestionSuggestionDto = {
      question: suggestion.question.trim(),
      options: suggestion.options || undefined,
      correctAnswer: correctAnswer,
      explanation: suggestion.explanation.trim(),
      difficulty: suggestion.difficulty || dto.difficulty,
    };

    // Only include category if it's provided in the suggestion or in the DTO
    if (suggestion.category || dto.category) {
      result.category = suggestion.category || dto.category;
    }

    return result;
  }

  private logUsage(
    dto: GenerateQuestionsDto,
    userId: string,
    usage: any,
  ): void {
    this.logger.log(
      `AI Usage - User: ${userId}, Course: ${dto.courseName}, Questions: ${dto.numberOfQuestions}, Tokens: ${usage.total_tokens}`,
    );

    // Here you could implement more detailed usage tracking
    // - Store in database for analytics
    // - Send to monitoring service
    // - Track costs per user/organization
  }

  // Health check method
  async healthCheck(): Promise<{ status: string; openaiConfigured: boolean }> {
    return {
      status: 'healthy',
      openaiConfigured: !!this.openaiApiKey,
    };
  }
}
