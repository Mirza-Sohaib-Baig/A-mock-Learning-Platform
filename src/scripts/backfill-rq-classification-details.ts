import * as dotenv from 'dotenv';
dotenv.config();

import { DataSource } from 'typeorm';
import { RQAssessmentResponse } from '../modules/rq-resilience/entities/rq-assessment-response.entity';
import { RQResilienceAssessment } from '../modules/rq-resilience/entities/rq-resilience-assessment.entity';
import { RQResponseStatus } from '../modules/rq-resilience/enums/response-status.enum';

/**
 * Classification details mapping
 * Same as in rq-resilience.service.ts
 */
const CLASSIFICATION_DETAILS: Record<
  string,
  Record<
    string,
    {
      definition: string;
      your_result: string;
      how_others_may_see_you: string;
      quick_tip: string;
    }
  >
> = {
  'Voice & Contribution': {
    Low: {
      definition: 'The confidence to speak up and share ideas.',
      your_result:
        'You may hesitate to contribute, especially in unfamiliar or high-stakes situations.',
      how_others_may_see_you: 'Quiet, cautious, or disengaged.',
      quick_tip: 'Start by sharing one small idea in group settings.',
    },
    Medium: {
      definition: 'The confidence to speak up and share ideas.',
      your_result:
        'You often contribute but may hold back depending on the context.',
      how_others_may_see_you: 'Engaged and thoughtful, but sometimes reserved.',
      quick_tip: 'Practice speaking up early in discussions to build momentum.',
    },
    High: {
      definition: 'The confidence to speak up and share ideas.',
      your_result:
        'You confidently voice your ideas and encourage others to do the same.',
      how_others_may_see_you: 'Proactive, engaged, and a positive contributor.',
      quick_tip:
        'Use your confidence to draw quieter voices into the conversation.',
    },
  },
  'Clarity & Expectations': {
    Low: {
      definition: 'Understanding roles, goals, and direction.',
      your_result: 'You may feel unsettled when goals are unclear or shifting.',
      how_others_may_see_you: 'Needing reassurance or direction.',
      quick_tip: 'Ask clarifying questions at the start of new tasks.',
    },
    Medium: {
      definition: 'Understanding roles, goals, and direction.',
      your_result:
        'You do well with clear expectations but may feel uneasy in ambiguity.',
      how_others_may_see_you:
        'Reliable when things are structured, occasionally uncertain in change.',
      quick_tip: 'Break unclear goals into smaller, actionable steps.',
    },
    High: {
      definition: 'Understanding roles, goals, and direction.',
      your_result:
        'You adjust well to changing goals and remain confident in uncertainty.',
      how_others_may_see_you: 'Dependable, proactive, and adaptable.',
      quick_tip: 'Help others by modeling calm in ambiguous situations.',
    },
  },
  'Respect & Inclusion': {
    Low: {
      definition: 'Valuing differences and fostering belonging.',
      your_result: 'You may overlook perspectives different from your own.',
      how_others_may_see_you: 'Closed off or selective in relationships.',
      quick_tip: 'Intentionally ask for input from someone different than you.',
    },
    Medium: {
      definition: 'Valuing differences and fostering belonging.',
      your_result:
        'You generally respect others but may not always ensure inclusion.',
      how_others_may_see_you:
        'Approachable, but sometimes unaware of quieter voices.',
      quick_tip: 'Pause to ensure everyone has had a chance to contribute.',
    },
    High: {
      definition: 'Valuing differences and fostering belonging.',
      your_result:
        'You actively welcome diverse perspectives and create belonging.',
      how_others_may_see_you: 'Inclusive, approachable, and trustworthy.',
      quick_tip: 'Continue modeling inclusion by inviting others to share.',
    },
  },
  'Support & Belonging': {
    Low: {
      definition: 'Valuing differences and fostering belonging.',
      your_result: 'You may overlook perspectives different from your own.',
      how_others_may_see_you: 'Closed off or selective in relationships.',
      quick_tip: 'Intentionally ask for input from someone different than you.',
    },
    Medium: {
      definition: 'Valuing differences and fostering belonging.',
      your_result:
        'You generally respect others but may not always ensure inclusion.',
      how_others_may_see_you:
        'Approachable, but sometimes unaware of quieter voices.',
      quick_tip: 'Pause to ensure everyone has had a chance to contribute.',
    },
    High: {
      definition: 'Valuing differences and fostering belonging.',
      your_result:
        'You actively welcome diverse perspectives and create belonging.',
      how_others_may_see_you: 'Inclusive, approachable, and trustworthy.',
      quick_tip: 'Continue modeling inclusion by inviting others to share.',
    },
  },
  'Feedback & Growth': {
    Low: {
      definition: 'Openness to feedback and learning from mistakes.',
      your_result: 'You may resist or take feedback personally.',
      how_others_may_see_you: 'Sensitive or defensive.',
      quick_tip:
        'Reframe feedback as information about the task, not yourself.',
    },
    Medium: {
      definition: 'Openness to feedback and learning from mistakes.',
      your_result: 'You are generally open but may feel uneasy with critique.',
      how_others_may_see_you:
        'Coachable and adaptable, but occasionally sensitive.',
      quick_tip: 'Ask clarifying questions to better understand feedback.',
    },
    High: {
      definition: 'Openness to feedback and learning from mistakes.',
      your_result: 'You embrace feedback as an opportunity to improve.',
      how_others_may_see_you: 'Adaptable, reflective, and growth-oriented.',
      quick_tip: 'Share with others how feedback has helped you grow.',
    },
  },
  'Growth Mindset & Learning': {
    Low: {
      definition: 'Openness to feedback and learning from mistakes.',
      your_result: 'You may resist or take feedback personally.',
      how_others_may_see_you: 'Sensitive or defensive.',
      quick_tip:
        'Reframe feedback as information about the task, not yourself.',
    },
    Medium: {
      definition: 'Openness to feedback and learning from mistakes.',
      your_result: 'You are generally open but may feel uneasy with critique.',
      how_others_may_see_you:
        'Coachable and adaptable, but occasionally sensitive.',
      quick_tip: 'Ask clarifying questions to better understand feedback.',
    },
    High: {
      definition: 'Openness to feedback and learning from mistakes.',
      your_result: 'You embrace feedback as an opportunity to improve.',
      how_others_may_see_you: 'Adaptable, reflective, and growth-oriented.',
      quick_tip: 'Share with others how feedback has helped you grow.',
    },
  },
  'Trust & Accountability': {
    Low: {
      definition: 'Reliability and follow-through in relationships.',
      your_result: 'You may struggle to follow through under stress.',
      how_others_may_see_you: 'Inconsistent or unreliable.',
      quick_tip: 'Use reminders or check-ins to reinforce commitments.',
    },
    Medium: {
      definition: 'Reliability and follow-through in relationships.',
      your_result:
        'You try to be dependable but sometimes slip in consistency.',
      how_others_may_see_you: 'Well-intentioned but not always steady.',
      quick_tip: 'Communicate proactively when you cannot meet expectations.',
    },
    High: {
      definition: 'Reliability and follow-through in relationships.',
      your_result: 'You consistently follow through and own your outcomes.',
      how_others_may_see_you: 'Trustworthy, dependable, and accountable.',
      quick_tip: 'Model accountability by sharing your commitments openly.',
    },
  },
  'Adaptability & Support': {
    Low: {
      definition: 'Flexibility under pressure and willingness to seek help.',
      your_result:
        'Sudden change may feel overwhelming and asking for help feels difficult.',
      how_others_may_see_you: 'Rigid or resistant to change.',
      quick_tip: 'Practice small daily changes to build flexibility.',
    },
    Medium: {
      definition: 'Flexibility under pressure and willingness to seek help.',
      your_result: 'You adapt fairly well but take time when change is sudden.',
      how_others_may_see_you: 'Flexible, though occasionally hesitant.',
      quick_tip:
        'Identify one supportive person to lean on during transitions.',
    },
    High: {
      definition: 'Flexibility under pressure and willingness to seek help.',
      your_result:
        'You handle change with agility and seek or offer support as needed.',
      how_others_may_see_you:
        'Resourceful, supportive, and steady under pressure.',
      quick_tip: 'Share strategies that help you adjust quickly.',
    },
  },
  'Meaning & Motivation': {
    Low: {
      definition: 'Connection to purpose, values, and personal drive.',
      your_result:
        'You may struggle to see meaning in daily tasks, leading to dips in motivation.',
      how_others_may_see_you: 'Disengaged or uncertain about direction.',
      quick_tip: 'Reflect on why your efforts matter to your future.',
    },
    Medium: {
      definition: 'Connection to purpose, values, and personal drive.',
      your_result: 'You find purpose at times but can lose drive under stress.',
      how_others_may_see_you:
        'Committed, though not always consistent in energy.',
      quick_tip: 'Link small tasks back to your bigger goals.',
    },
    High: {
      definition: 'Connection to purpose, values, and personal drive.',
      your_result:
        'You are energized by values and purpose, sustaining motivation even in challenges.',
      how_others_may_see_you: 'Passionate, inspiring, and committed.',
      quick_tip: 'Share your "why" to encourage others.',
    },
  },
  'Emotional Regulation': {
    Low: {
      definition: 'Connection to purpose, values, and personal drive.',
      your_result:
        'You may struggle to see meaning in daily tasks, leading to dips in motivation.',
      how_others_may_see_you: 'Disengaged or uncertain about direction.',
      quick_tip: 'Reflect on why your efforts matter to your future.',
    },
    Medium: {
      definition: 'Connection to purpose, values, and personal drive.',
      your_result: 'You find purpose at times but can lose drive under stress.',
      how_others_may_see_you:
        'Committed, though not always consistent in energy.',
      quick_tip: 'Link small tasks back to your bigger goals.',
    },
    High: {
      definition: 'Connection to purpose, values, and personal drive.',
      your_result:
        'You are energized by values and purpose, sustaining motivation even in challenges.',
      how_others_may_see_you: 'Passionate, inspiring, and committed.',
      quick_tip: 'Share your "why" to encourage others.',
    },
  },
  'Problem Solving & Confidence': {
    Low: {
      definition: 'Constructive decision-making and persistence.',
      your_result:
        'You may second-guess yourself and avoid decisions under pressure.',
      how_others_may_see_you: 'Hesitant or lacking confidence.',
      quick_tip: 'Break challenges into smaller steps to build momentum.',
    },
    Medium: {
      definition: 'Constructive decision-making and persistence.',
      your_result:
        'You solve problems effectively but sometimes hesitate in complex situations.',
      how_others_may_see_you: 'Thoughtful, but occasionally cautious.',
      quick_tip: 'Build confidence by tracking decisions that worked well.',
    },
    High: {
      definition: 'Constructive decision-making and persistence.',
      your_result:
        'You approach problems with confidence and persist through obstacles.',
      how_others_may_see_you: 'Resourceful, steady, and solution-focused.',
      quick_tip: 'Teach others how you approach problem-solving.',
    },
  },
  'Problem-Solving & Initiative': {
    Low: {
      definition: 'Constructive decision-making and persistence.',
      your_result:
        'You may second-guess yourself and avoid decisions under pressure.',
      how_others_may_see_you: 'Hesitant or lacking confidence.',
      quick_tip: 'Break challenges into smaller steps to build momentum.',
    },
    Medium: {
      definition: 'Constructive decision-making and persistence.',
      your_result:
        'You solve problems effectively but sometimes hesitate in complex situations.',
      how_others_may_see_you: 'Thoughtful, but occasionally cautious.',
      quick_tip: 'Build confidence by tracking decisions that worked well.',
    },
    High: {
      definition: 'Constructive decision-making and persistence.',
      your_result:
        'You approach problems with confidence and persist through obstacles.',
      how_others_may_see_you: 'Resourceful, steady, and solution-focused.',
      quick_tip: 'Teach others how you approach problem-solving.',
    },
  },
};

/**
 * Map internal classification to user-facing classification
 */
function mapClassificationToUserFacing(
  classification: 'Low' | 'Developing' | 'Strong',
): 'Low' | 'Medium' | 'High' {
  switch (classification) {
    case 'Low':
      return 'Low';
    case 'Developing':
      return 'Medium';
    case 'Strong':
      return 'High';
    default:
      return 'Medium';
  }
}

/**
 * Get classification details for a section
 */
function getClassificationDetails(
  sectionTitle: string,
  classification: 'Low' | 'Developing' | 'Strong',
): {
  definition: string;
  your_result: string;
  how_others_may_see_you: string;
  quick_tip: string;
} | null {
  const userFacingClassification =
    mapClassificationToUserFacing(classification);
  const sectionDetails = CLASSIFICATION_DETAILS[sectionTitle];

  if (!sectionDetails) {
    return null;
  }

  const classificationDetails = sectionDetails[userFacingClassification];

  if (!classificationDetails) {
    return null;
  }

  return classificationDetails;
}

/**
 * Backfill classification details for existing RQ assessment responses
 */
async function backfillClassificationDetails() {
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST,
    port: parseInt(process.env.DB_PORT || '5432'),
    username: process.env.DB_USER,
    password: String(process.env.DB_PASSWORD || ''),
    database: process.env.DB_NAME,
    synchronize: false,
    logging: false,
    entities: ['src/modules/**/entities/*.entity.ts'],
  });

  try {
    console.log('Connecting to database...');
    await dataSource.initialize();
    console.log('Connected to database successfully!');

    const responseRepository = dataSource.getRepository(RQAssessmentResponse);
    const assessmentRepository = dataSource.getRepository(
      RQResilienceAssessment,
    );

    // Find all completed responses
    console.log('Finding completed RQ assessment responses...');
    const completedResponses = await responseRepository.find({
      where: {
        status: RQResponseStatus.COMPLETED,
      },
      relations: ['assessment', 'assessment.sections'],
    });

    console.log(`Found ${completedResponses.length} completed responses`);

    let updatedCount = 0;
    let skippedCount = 0;
    let errorCount = 0;

    for (const response of completedResponses) {
      try {
        if (
          !response.domainScores ||
          Object.keys(response.domainScores).length === 0
        ) {
          console.log(
            `Skipping response ${response.responseId} - no domain scores`,
          );
          skippedCount++;
          continue;
        }

        // Check if already has classification details
        const firstSection = Object.keys(response.domainScores)[0];
        const firstScore = response.domainScores[firstSection];
        if (firstScore && firstScore.your_result) {
          console.log(
            `Skipping response ${response.responseId} - already has classification details`,
          );
          skippedCount++;
          continue;
        }

        // Update domain scores with classification details
        const updatedDomainScores: Record<string, any> = {};

        for (const [sectionTitle, score] of Object.entries(
          response.domainScores,
        )) {
          const classificationDetails = getClassificationDetails(
            sectionTitle,
            score.classification,
          );

          updatedDomainScores[sectionTitle] = {
            ...score,
            definition:
              classificationDetails?.definition || score.definition || '',
            your_result: classificationDetails?.your_result,
            how_others_may_see_you:
              classificationDetails?.how_others_may_see_you,
            quick_tip: classificationDetails?.quick_tip,
          };
        }

        // Update the response
        response.domainScores = updatedDomainScores;
        await responseRepository.save(response);

        updatedCount++;
        if (updatedCount % 10 === 0) {
          console.log(`Updated ${updatedCount} responses...`);
        }
      } catch (error) {
        console.error(`Error updating response ${response.responseId}:`, error);
        errorCount++;
      }
    }

    console.log('\n=== Backfill Summary ===');
    console.log(`Total responses found: ${completedResponses.length}`);
    console.log(`Successfully updated: ${updatedCount}`);
    console.log(`Skipped (already updated or no scores): ${skippedCount}`);
    console.log(`Errors: ${errorCount}`);
    console.log('========================\n');
  } catch (error) {
    console.error('Error during backfill:', error);
    throw error;
  } finally {
    await dataSource.destroy();
    console.log('Database connection closed');
  }
}

// Run the backfill
backfillClassificationDetails()
  .then(() => {
    console.log('Backfill completed successfully!');
    process.exit(0);
  })
  .catch((error) => {
    console.error('Backfill failed:', error);
    process.exit(1);
  });
