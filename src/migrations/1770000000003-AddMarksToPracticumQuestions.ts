import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMarksToPracticumQuestions1770000000003
  implements MigrationInterface
{
  name = 'AddMarksToPracticumQuestions1770000000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Update all practicum exams to add marks: 0 to questions that don't have marks
    // This handles existing questions in the problem JSONB field
    // Preserves other properties in the problem JSONB object
    await queryRunner.query(`
      UPDATE "exams"
      SET "problem" = jsonb_set(
        "problem",
        '{questions}',
        (
          SELECT jsonb_agg(
            CASE
              WHEN question->>'marks' IS NULL OR question->>'marks' = 'null' THEN
                question || '{"marks": 0}'::jsonb
              ELSE
                question
            END
          )
          FROM jsonb_array_elements("problem"->'questions') AS question
        ),
        true
      )
      WHERE 
        "examCategory" = 'practicum'
        AND "problem" IS NOT NULL
        AND "problem"->'questions' IS NOT NULL
        AND jsonb_typeof("problem"->'questions') = 'array'
        AND EXISTS (
          SELECT 1
          FROM jsonb_array_elements("problem"->'questions') AS question
          WHERE question->>'marks' IS NULL OR question->>'marks' = 'null'
        )
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove marks field from questions
    // This is a rollback operation
    // Preserves other properties in the problem JSONB object
    await queryRunner.query(`
      UPDATE "exams"
      SET "problem" = jsonb_set(
        "problem",
        '{questions}',
        (
          SELECT jsonb_agg(question - 'marks')
          FROM jsonb_array_elements("problem"->'questions') AS question
        ),
        true
      )
      WHERE 
        "examCategory" = 'practicum'
        AND "problem" IS NOT NULL
        AND "problem"->'questions' IS NOT NULL
        AND jsonb_typeof("problem"->'questions') = 'array'
        AND EXISTS (
          SELECT 1
          FROM jsonb_array_elements("problem"->'questions') AS question
          WHERE question->>'marks' IS NOT NULL
        )
    `);
  }
}

