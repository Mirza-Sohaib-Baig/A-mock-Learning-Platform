import * as dotenv from 'dotenv';
dotenv.config();

import AppDataSource from '../../data-source';
import { RQResilienceAssessment } from '../modules/rq-resilience/entities/rq-resilience-assessment.entity';
import { RQAssessmentSection } from '../modules/rq-resilience/entities/rq-assessment-section.entity';
import { RQAssessmentQuestion } from '../modules/rq-resilience/entities/rq-assessment-question.entity';
import { RQAssessmentStatus } from '../modules/rq-resilience/enums/assessment-status.enum';
import { RQQuestionType } from '../modules/rq-resilience/enums/question-type.enum';

const assessmentData = {
  'Voice & Contribution': [
    'I feel comfortable offering ideas to my group/class/team.',
    "My input is valued even if it's not used.",
    'I feel safe speaking up, even when I disagree.',
    'I am encouraged to participate in group discussions.',
    'I take initiative to offer suggestions before being asked.',
    'I can advocate for my perspective even when outcomes are uncertain.',
    'I feel heard when I share my perspective.',
    'I prepare one idea in advance before discussions.',
    'I express concerns respectfully even if others disagree.',
    'I encourage quieter peers or group members to contribute.',
  ],

  'Clarity & Expectations': [
    'Unclear expectations create stress for me. (reverse scored)',
    'I understand what is expected of me day to day.',
    'My goals and responsibilities are clearly communicated.',
    'I know what success looks like in my responsibilities.',
    'I can adjust when goals or priorities change.',
    'I ask questions when I need clarity.',
    'Instructions or guidelines given to me are easy to follow.',
    'I know who to approach if I need help understanding expectations.',
    'I receive regular updates when priorities shift.',
    'I take initiative to clarify expectations before starting tasks.',
  ],

  'Trust & Accountability': [
    'I can rely on others to follow through on their commitments.',
    'I admit when I make mistakes instead of hiding them.',
    'Others trust me to complete my work on time.',
    'I trust my group/class/team to support me when challenges arise.',
    'People do what they say they will do here.',
    'I keep my commitments consistently.',
    'I follow through on tasks, even under pressure.',
    'I communicate honestly if I cannot meet expectations.',
    'I build trust through transparency and honesty.',
    'I hold myself accountable for both mistakes and successes.',
  ],

  'Support & Belonging': [
    'I feel included and accepted by the people I work or study with.',
    'I can ask others for help without fear of judgment.',
    'I feel like I belong to this group/class/team.',
    'I build positive relationships with the people I work with.',
    "People check in on each other's well-being.",
    'I make an effort to include others in activities and decisions.',
    'I feel valued as part of this group.',
    'I help others feel welcome and supported.',
    'I collaborate effectively with others.',
    'I contribute to creating an inclusive environment.',
  ],

  'Emotional Regulation': [
    'I stay calm even when situations become stressful.',
    'I can manage my emotions without shutting down.',
    'I stay focused even when I feel overwhelmed.',
    'I think clearly under pressure.',
    'I can identify when my emotions affect my decisions.',
    'I take steps to calm myself when frustrated.',
    'I can express my emotions in a healthy and constructive way.',
    'I manage stress without letting it control me.',
    'I can remain patient even in difficult situations.',
    'I pause and think before reacting emotionally.',
  ],

  'Problem-Solving & Initiative': [
    'I look for solutions instead of focusing on problems.',
    'I take initiative to solve problems without waiting to be told.',
    'I break challenges into smaller, manageable steps.',
    'I think creatively when faced with obstacles.',
    'I help others find solutions to challenges.',
    'I take responsibility for finding ways to get unstuck.',
    'I analyze situations before deciding what to do.',
    'I learn from past problems to make better decisions.',
    'I stay persistent when solving difficult problems.',
    'I think ahead to prevent issues before they happen.',
  ],

  'Adaptability & Support': [
    'I can adapt my workflow when goals or timelines change.',
    "When things don't go as planned, I can adapt quickly.",
    'My group adapts well to unexpected challenges.',
    'People support each other during times of change.',
    'I have access to resources that help me manage stress.',
    'I adjust well to unexpected change.',
    'I ask for help when necessary, without hesitation.',
    'I rebound quickly from setbacks or disappointments.',
    'I cope effectively with stress and uncertainty.',
    'I support others in adapting to change.',
  ],

  'Growth Mindset & Learning': [
    'I believe challenges help me grow.',
    'I am willing to learn from mistakes.',
    'I see opportunities in difficult situations.',
    'I seek feedback to improve my performance.',
    'I set personal goals for growth.',
    'I reflect on what I learn from each experience.',
    'I believe abilities can improve with effort.',
    'I look for lessons in setbacks.',
    'I take responsibility for my own learning.',
    'I actively work to strengthen my skills.',
  ],
};

async function seedRQResilienceAssessment() {
  try {
    // Initialize the data source
    await AppDataSource.initialize();
    console.log('✅ Data Source has been initialized!');

    // Get repositories
    const assessmentRepository = AppDataSource.getRepository(
      RQResilienceAssessment,
    );
    const sectionRepository = AppDataSource.getRepository(RQAssessmentSection);
    const questionRepository =
      AppDataSource.getRepository(RQAssessmentQuestion);

    console.log('🚀 Starting RRI Resilience Assessment seeding...');

    // Check if assessment already exists
    const existingAssessment = await assessmentRepository.findOne({
      where: { title: 'RRI Resilience Assessment' },
    });

    if (existingAssessment) {
      console.log('ℹ️  RRI Resilience Assessment already exists. Skipping...');
      await AppDataSource.destroy();
      return;
    }

    // Step 1: Create the assessment
    console.log('📋 Creating RRI Resilience Assessment...');
    const assessment = assessmentRepository.create({
      title: 'RRI Resilience Assessment',
      description:
        'A comprehensive assessment of your resilience across 8 key domains. Rate each statement from 1 (Strongly Disagree) to 10 (Strongly Agree), with 5 being Neutral.',
      instructions:
        'Please read each statement carefully and rate how well it describes you or your experience. Use the scale from 1 (Strongly Disagree) to 10 (Strongly Agree), with 5 being Neutral. Be honest and thoughtful in your responses.',
      overview:
        'The RRI (Resilience Readiness Index) model describes 8 key domains of resilience that contribute to personal and professional success. This assessment helps you understand your strengths and areas for growth across these domains: Voice & Contribution, Clarity & Expectations, Trust & Accountability, Support & Belonging, Emotional Regulation, Problem-Solving & Initiative, Adaptability & Support, and Growth Mindset & Learning.',
      status: RQAssessmentStatus.PUBLISHED,
      isActive: true,
      activeOnWebsite: 1,
      publishedAt: new Date(),
    });

    const savedAssessment = await assessmentRepository.save(assessment);
    console.log(`✅ Created assessment: ${savedAssessment.assessmentId}`);

    // Step 2: Create sections and questions
    const sectionOrder = Object.keys(assessmentData);
    let globalQuestionOrder = 1;

    for (
      let sectionIndex = 0;
      sectionIndex < sectionOrder.length;
      sectionIndex++
    ) {
      const sectionName = sectionOrder[sectionIndex];
      const questions =
        assessmentData[sectionName as keyof typeof assessmentData];

      console.log(`📝 Creating section: ${sectionName}...`);

      // Create section
      const section = sectionRepository.create({
        assessmentId: savedAssessment.assessmentId,
        title: sectionName,
        description: `Questions related to ${sectionName}`,
        order: sectionIndex + 1,
      });

      const savedSection = await sectionRepository.save(section);
      console.log(`  ✅ Created section: ${savedSection.sectionId}`);

      // Create questions for this section
      for (
        let questionIndex = 0;
        questionIndex < questions.length;
        questionIndex++
      ) {
        const questionText = questions[questionIndex];
        const isReverseScored = questionText.includes('(reverse scored)');
        const cleanQuestionText = questionText
          .replace(' (reverse scored)', '')
          .trim();

        const question = questionRepository.create({
          sectionId: savedSection.sectionId,
          questionText: cleanQuestionText,
          questionType: RQQuestionType.RATING,
          order: questionIndex + 1,
          isRequired: true,
          options: {
            min: 1,
            max: 10,
            step: 1,
            labels: {
              1: 'Strongly Disagree',
              5: 'Neutral',
              10: 'Strongly Agree',
            },
          },
          settings: {
            reverseScored: isReverseScored,
          },
        });

        await questionRepository.save(question);
        globalQuestionOrder++;
      }

      console.log(
        `  ✅ Created ${questions.length} questions for ${sectionName}`,
      );
    }

    console.log('✅ RRI Resilience Assessment seeded successfully!');
    console.log(`📊 Summary:`);
    console.log(`   - Assessment: ${savedAssessment.title}`);
    console.log(`   - Sections: ${sectionOrder.length}`);
    console.log(`   - Total Questions: ${globalQuestionOrder - 1}`);

    await AppDataSource.destroy();
    console.log('✅ Data Source has been closed!');
  } catch (error) {
    console.error('❌ Error seeding RQ Resilience Assessment:', error);
    if (AppDataSource.isInitialized) {
      await AppDataSource.destroy();
    }
    process.exit(1);
  }
}

// Run the seed function
seedRQResilienceAssessment();
