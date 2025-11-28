import { Injectable } from '@nestjs/common';
import { ProfileQuestion } from '../entities/profile-question.entity';
import { ProfileQuestionAnswer } from '../entities/profile-question-answer.entity';

export interface ProfileCompletionData {
  totalQuestions: number;
  answeredQuestions: number;
  completionPercentage: number;
  missingQuestions: ProfileQuestion[];
  answeredQuestionsData: ProfileQuestionAnswer[];
}

@Injectable()
export class ProfileCompletionService {
  /**
   * Calculate profile completion percentage based on active required questions
   * @param questions - Active profile questions
   * @param userAnswers - User's answers to profile questions
   * @returns Profile completion data
   */
  calculateProfileCompletion(
    questions: ProfileQuestion[],
    userAnswers: ProfileQuestionAnswer[],
  ): ProfileCompletionData {
    // Filter only active and required questions
    const requiredQuestions = questions.filter(
      (q) => q.isActive && q.isRequired,
    );
    const totalQuestions = requiredQuestions.length;

    let answeredQuestions = 0;
    const missingQuestions: ProfileQuestion[] = [];
    const answeredQuestionsData: ProfileQuestionAnswer[] = [];

    // Check each required question
    requiredQuestions.forEach((question) => {
      const userAnswer = userAnswers.find(
        (answer) => answer.question.id === question.id,
      );

      if (
        userAnswer &&
        userAnswer.answerValue &&
        userAnswer.answerValue.trim() !== ''
      ) {
        answeredQuestions++;
        answeredQuestionsData.push(userAnswer);
      } else {
        missingQuestions.push(question);
      }
    });

    const completionPercentage =
      totalQuestions > 0
        ? Math.round((answeredQuestions / totalQuestions) * 100)
        : 0;

    return {
      totalQuestions,
      answeredQuestions,
      completionPercentage,
      missingQuestions,
      answeredQuestionsData,
    };
  }

  /**
   * Check if a specific question is answered
   */
  isQuestionAnswered(
    questionId: string,
    userAnswers: ProfileQuestionAnswer[],
  ): boolean {
    const answer = userAnswers.find((a) => a.question.id === questionId);
    return !!(answer && answer.answerValue && answer.answerValue.trim() !== '');
  }

  /**
   * Get user's answer for a specific question
   */
  getUserAnswer(
    questionId: string,
    userAnswers: ProfileQuestionAnswer[],
  ): ProfileQuestionAnswer | null {
    return userAnswers.find((a) => a.question.id === questionId) || null;
  }

  /**
   * Get all profile questions with their current status for a user
   */
  getProfileQuestionsStatus(
    questions: ProfileQuestion[],
    userAnswers: ProfileQuestionAnswer[],
  ) {
    return questions.map((question) => ({
      question,
      isAnswered: this.isQuestionAnswered(question.id, userAnswers),
      userAnswer: this.getUserAnswer(question.id, userAnswers),
      isRequired: question.isRequired,
      isActive: question.isActive,
    }));
  }

  /**
   * Get questions by category
   */
  getQuestionsByCategory(
    questions: ProfileQuestion[],
    category: string,
  ): ProfileQuestion[] {
    return questions.filter((q) => q.category === category && q.isActive);
  }
}
