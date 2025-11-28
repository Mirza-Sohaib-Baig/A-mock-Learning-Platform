import * as dotenv from 'dotenv';
dotenv.config();

import { DataSource } from 'typeorm';
import { User } from '../modules/users/entities/user.entity';
import { Role } from '../modules/roles/entities/role.entity';
import { Permission } from '../modules/permissions/entities/permission.entity';
import { UserProfile } from '../modules/users/entities/user-profile.entity';
import { CareerObjective } from '../modules/users/entities/career-objective.entity';
import { LearningGoal } from '../modules/users/entities/learning-goal.entity';
import { EmploymentHistory } from '../modules/users/entities/employment-history.entity';
import {
  ProfileQuestion,
  QuestionType,
} from '../modules/users/entities/profile-question.entity';
import { ProfileQuestionAnswer } from '../modules/users/entities/profile-question-answer.entity';

const AppDataSource = new DataSource({
  type: 'postgres',
  host: process.env.DB_HOST,
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USER,
  password: String(process.env.DB_PASSWORD || ''),
  database: process.env.DB_NAME,
  entities: [
    User,
    Role,
    Permission,
    UserProfile,
    CareerObjective,
    LearningGoal,
    EmploymentHistory,
    ProfileQuestion,
    ProfileQuestionAnswer,
  ],
  synchronize: false,
  logging: false,
});

console.log('ENV values:', {
  DB_HOST: process.env.DB_HOST,
  DB_PORT: process.env.DB_PORT,
  DB_USER: process.env.DB_USER,
  password: String(process.env.DB_PASSWORD || ''),
  DB_NAME: process.env.DB_NAME,
});

async function seedProfileQuestions() {
  try {
    // Initialize the data source
    await AppDataSource.initialize();
    console.log('✅ Data Source has been initialized!');

    // Get repository
    const profileQuestionRepository =
      AppDataSource.getRepository(ProfileQuestion);

    console.log('🚀 Starting profile questions seeding...');

    // Define the onboarding questions data
    const profileQuestionsData = [
      {
        id: 'd49920e4-d529-4ece-a9bc-7765e58578c9',
        questionText: 'Q1: Experience Level',
        label: 'Tell us about your experience level',
        description:
          'Please select your current level of experience in your field',
        questionType: QuestionType.SINGLE_CHOICE,
        options: [
          'Beginner (0-2 years)',
          'Intermediate (3-5 years)',
          'Advanced (5+years)',
          'Expert (10+ years)',
        ],
        isActive: true,
        isRequired: true,
        sortOrder: 1,
        weight: 3,
        category: 'experience',
      },
      {
        id: '64d15002-73e5-4480-9921-979bedc5c5da',
        questionText: 'Q2: Education Level',
        label: 'What is your highest level of education?',
        description: 'Please select your highest level of education completed',
        questionType: QuestionType.SINGLE_CHOICE,
        options: [
          'High School',
          'Associates Degree',
          'Bachelors Degree',
          'Masters Degree',
        ],
        isActive: true,
        isRequired: true,
        sortOrder: 2,
        weight: 2,
        category: 'education',
      },
      {
        id: 'b1c8fc00-502c-41e9-8222-39b95ad3ce61',
        questionText: 'Q3: Learning Preferences',
        label: 'Help us understand how you learn best',
        description: 'Select the learning approach that works best for you',
        questionType: QuestionType.SINGLE_CHOICE,
        options: [
          'Visual (videos, diagrams)',
          'Auditory (audio, podcasts)',
          'Kinesthetic (hands-on, physical)',
          'Text-based (articles, books)',
        ],
        isActive: true,
        isRequired: true,
        sortOrder: 3,
        weight: 1,
        category: 'learning_preferences',
      },
      {
        id: 'a7f3d412-8b94-4c6e-9821-45b7c8e9f123',
        questionText: 'Q4: Coding Comfort Level',
        label: 'How comfortable are you with writing code?',
        description:
          'Please select your current comfort level with coding and programming',
        questionType: QuestionType.SINGLE_CHOICE,
        options: [
          "I've never written code before",
          "I've done a bit of coding in school or tutorials",
          'I can build small projects with guidance',
          "I'm confident in building complete applications",
        ],
        isActive: true,
        isRequired: false,
        sortOrder: 4,
        weight: 2,
        category: 'technical_skills',
      },
      {
        id: 'b2e5f789-1c3d-4e6f-a234-56789abcdef0',
        questionText: 'Q5: Area of Interest',
        label: 'Which area interests you the most?',
        description:
          'Select the technology area that most interests you for your learning journey',
        questionType: QuestionType.SINGLE_CHOICE,
        options: [
          'Web Development',
          'Data Science & Analytics',
          'Cybersecurity',
          'Project Management',
        ],
        isActive: true,
        isRequired: false,
        sortOrder: 5,
        weight: 2,
        category: 'interests',
      },
      {
        id: 'c3f6a890-2d4e-5f7a-b345-6789bcdef012',
        questionText: 'Q6: Employment Status',
        label: "What's your current employment status?",
        description:
          'Please select your current employment situation to help us tailor your learning experience',
        questionType: QuestionType.SINGLE_CHOICE,
        options: [
          'Student',
          'Unemployed but seeking opportunities',
          'Working part-time or freelancing',
          'Employed full-time',
        ],
        isActive: true,
        isRequired: false,
        sortOrder: 6,
        weight: 1,
        category: 'employment',
      },
      {
        id: 'd4a7b901-3e5f-6a8b-c456-789cdef01234',
        questionText: 'Q7: Tool/Tech Familiarity',
        label: 'Which of these tools or technologies have you used before?',
        description:
          'Select your level of familiarity with common tools and technologies',
        questionType: QuestionType.SINGLE_CHOICE,
        options: [
          'None',
          'Microsoft Excel or Google Sheets',
          'HTML/CSS or basic Python',
          'Git, VS Code, or any programming frameworks',
        ],
        isActive: true,
        isRequired: false,
        sortOrder: 7,
        weight: 2,
        category: 'technical_familiarity',
      },
      {
        id: 'e5b8c012-4f6a-7b9c-d567-89def0123456',
        questionText: 'Q8: Learning Goal',
        label: 'What is your primary goal for joining this platform?',
        description:
          'Help us understand your main objective so we can provide the best learning path for you',
        questionType: QuestionType.SINGLE_CHOICE,
        options: [
          'Learn a new skill or explore interests',
          'Get certified for career growth',
          'Upskill while working',
          'Switch careers into tech',
        ],
        isActive: true,
        isRequired: false,
        sortOrder: 8,
        weight: 3,
        category: 'goals',
      },
      // guage questions
    ];

    // Check if questions already exist
    for (const questionData of profileQuestionsData) {
      const existingQuestion = await profileQuestionRepository.findOne({
        where: { id: questionData.id },
      });

      if (existingQuestion) {
        console.log(
          `⚠️  Profile question "${questionData.questionText}" already exists. Skipping...`,
        );
        continue;
      }

      // Create new profile question
      const profileQuestion = profileQuestionRepository.create(questionData);
      await profileQuestionRepository.save(profileQuestion);

      console.log(
        `✅ Created profile question: "${questionData.questionText}"`,
      );
    }

    console.log('🎉 Profile questions seeding completed successfully!');
  } catch (error) {
    console.error('❌ Error during profile questions seeding:', error);
    throw error;
  } finally {
    // Clean up the data source
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
      console.log('🔌 Data Source connection closed');
    }
  }
}

// Run the seeder
seedProfileQuestions()
  .then(() => {
    console.log('✨ Profile questions seeding process completed!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Profile questions seeding failed:', error);
    process.exit(1);
  });
