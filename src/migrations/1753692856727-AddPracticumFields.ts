import { MigrationInterface, QueryRunner } from "typeorm";

export class AddPracticumFields1753692856727 implements MigrationInterface {
    name = 'AddPracticumFields1753692856727'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "course" DROP CONSTRAINT "course_instructor_id_lms_user_user_id_fk"`);
        await queryRunner.query(`ALTER TABLE "course" DROP CONSTRAINT "course_organization_id_organization_organization_id_fk"`);
        await queryRunner.query(`ALTER TABLE "course" DROP CONSTRAINT "course_access_level_id_access_level_access_level_id_fk"`);
        await queryRunner.query(`ALTER TABLE "role_permissions" DROP CONSTRAINT "fk_role_permissions_role_id"`);
        await queryRunner.query(`ALTER TABLE "role_permissions" DROP CONSTRAINT "fk_role_permissions_permission_id"`);
        await queryRunner.query(`DROP INDEX "public"."idx_role_status"`);
        await queryRunner.query(`DROP INDEX "public"."idx_role_permissions_role_id"`);
        await queryRunner.query(`DROP INDEX "public"."idx_role_permissions_permission_id"`);
        await queryRunner.query(`ALTER TABLE "course" DROP COLUMN "organization_id"`);
        await queryRunner.query(`ALTER TABLE "course" DROP COLUMN "access_level_id"`);
        await queryRunner.query(`CREATE TYPE "public"."exam_questions_difficultylevel_enum" AS ENUM('easy', 'medium', 'hard')`);
        await queryRunner.query(`ALTER TABLE "exam_questions" ADD "difficultyLevel" "public"."exam_questions_difficultylevel_enum" NOT NULL DEFAULT 'medium'`);
        await queryRunner.query(`ALTER TABLE "exams" ADD "problem" jsonb`);
        await queryRunner.query(`ALTER TABLE "exams" ADD "rubric" jsonb`);
        await queryRunner.query(`ALTER TABLE "exams" ADD "exam_score" numeric(5,2)`);
        await queryRunner.query(`ALTER TABLE "role" DROP CONSTRAINT "UQ_ae4578dcaed5adff96595e61660"`);
        await queryRunner.query(`ALTER TABLE "role" DROP COLUMN "name"`);
        await queryRunner.query(`ALTER TABLE "role" ADD "name" character varying(255) NOT NULL`);
        await queryRunner.query(`ALTER TABLE "role" ADD CONSTRAINT "UQ_ae4578dcaed5adff96595e61660" UNIQUE ("name")`);
        await queryRunner.query(`ALTER TABLE "user_roles" DROP CONSTRAINT "FK_87b8888186ca9769c960e926870"`);
        await queryRunner.query(`ALTER TABLE "user_permissions" DROP CONSTRAINT "FK_3495bd31f1862d02931e8e8d2e8"`);
        await queryRunner.query(`ALTER TABLE "lms_user" ALTER COLUMN "user_id" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "lms_user" ALTER COLUMN "user_id" SET DEFAULT gen_random_uuid()`);
        await queryRunner.query(`ALTER TABLE "course" ALTER COLUMN "course_id" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "course" ALTER COLUMN "course_id" SET DEFAULT gen_random_uuid()`);
        await queryRunner.query(`ALTER TABLE "course" ALTER COLUMN "duration" SET DEFAULT 0`);
        await queryRunner.query(`CREATE INDEX "IDX_06ccdafcccf342078162c12753" ON "role" ("status") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "IDX_ae4578dcaed5adff96595e6166" ON "role" ("name") `);
        await queryRunner.query(`CREATE INDEX "IDX_13b56b6399a831dcc8d8dcbd8e" ON "exam_questions" ("difficultyLevel") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "course_public_course_id_key" ON "course" ("public_course_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "course_pkey" ON "course" ("course_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_178199805b901ccd220ab7740e" ON "role_permissions" ("role_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_17022daf3f885f7d35423e9971" ON "role_permissions" ("permission_id") `);
        await queryRunner.query(`ALTER TABLE "course" ADD CONSTRAINT "FK_deca5c9911b3b2100b361060826" FOREIGN KEY ("instructor_id") REFERENCES "lms_user"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "role_permissions" ADD CONSTRAINT "FK_178199805b901ccd220ab7740ec" FOREIGN KEY ("role_id") REFERENCES "role"("id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "role_permissions" ADD CONSTRAINT "FK_17022daf3f885f7d35423e9971e" FOREIGN KEY ("permission_id") REFERENCES "permission"("id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "user_roles" ADD CONSTRAINT "FK_87b8888186ca9769c960e926870" FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "user_permissions" ADD CONSTRAINT "FK_3495bd31f1862d02931e8e8d2e8" FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "user_permissions" DROP CONSTRAINT "FK_3495bd31f1862d02931e8e8d2e8"`);
        await queryRunner.query(`ALTER TABLE "user_roles" DROP CONSTRAINT "FK_87b8888186ca9769c960e926870"`);
        await queryRunner.query(`ALTER TABLE "role_permissions" DROP CONSTRAINT "FK_17022daf3f885f7d35423e9971e"`);
        await queryRunner.query(`ALTER TABLE "role_permissions" DROP CONSTRAINT "FK_178199805b901ccd220ab7740ec"`);
        await queryRunner.query(`ALTER TABLE "course" DROP CONSTRAINT "FK_deca5c9911b3b2100b361060826"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_17022daf3f885f7d35423e9971"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_178199805b901ccd220ab7740e"`);
        await queryRunner.query(`DROP INDEX "public"."course_pkey"`);
        await queryRunner.query(`DROP INDEX "public"."course_public_course_id_key"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_13b56b6399a831dcc8d8dcbd8e"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ae4578dcaed5adff96595e6166"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_06ccdafcccf342078162c12753"`);
        await queryRunner.query(`ALTER TABLE "course" ALTER COLUMN "duration" SET DEFAULT '0'`);
        await queryRunner.query(`ALTER TABLE "course" ALTER COLUMN "course_id" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "course" ALTER COLUMN "course_id" SET DEFAULT uuid_generate_v4()`);
        await queryRunner.query(`ALTER TABLE "lms_user" ALTER COLUMN "user_id" DROP DEFAULT`);
        await queryRunner.query(`ALTER TABLE "lms_user" ALTER COLUMN "user_id" SET DEFAULT uuid_generate_v4()`);
        await queryRunner.query(`ALTER TABLE "user_permissions" ADD CONSTRAINT "FK_3495bd31f1862d02931e8e8d2e8" FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "user_roles" ADD CONSTRAINT "FK_87b8888186ca9769c960e926870" FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE`);
        await queryRunner.query(`ALTER TABLE "role" DROP CONSTRAINT "UQ_ae4578dcaed5adff96595e61660"`);
        await queryRunner.query(`ALTER TABLE "role" DROP COLUMN "name"`);
        await queryRunner.query(`ALTER TABLE "role" ADD "name" character varying NOT NULL`);
        await queryRunner.query(`ALTER TABLE "role" ADD CONSTRAINT "UQ_ae4578dcaed5adff96595e61660" UNIQUE ("name")`);
        await queryRunner.query(`ALTER TABLE "exams" DROP COLUMN "exam_score"`);
        await queryRunner.query(`ALTER TABLE "exams" DROP COLUMN "rubric"`);
        await queryRunner.query(`ALTER TABLE "exams" DROP COLUMN "problem"`);
        await queryRunner.query(`ALTER TABLE "exam_questions" DROP COLUMN "difficultyLevel"`);
        await queryRunner.query(`DROP TYPE "public"."exam_questions_difficultylevel_enum"`);
        await queryRunner.query(`ALTER TABLE "course" ADD "access_level_id" uuid`);
        await queryRunner.query(`ALTER TABLE "course" ADD "organization_id" uuid`);
        await queryRunner.query(`CREATE INDEX "idx_role_permissions_permission_id" ON "role_permissions" ("permission_id") `);
        await queryRunner.query(`CREATE INDEX "idx_role_permissions_role_id" ON "role_permissions" ("role_id") `);
        await queryRunner.query(`CREATE INDEX "idx_role_status" ON "role" ("status") `);
        await queryRunner.query(`ALTER TABLE "role_permissions" ADD CONSTRAINT "fk_role_permissions_permission_id" FOREIGN KEY ("permission_id") REFERENCES "permission"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "role_permissions" ADD CONSTRAINT "fk_role_permissions_role_id" FOREIGN KEY ("role_id") REFERENCES "role"("id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "course" ADD CONSTRAINT "course_access_level_id_access_level_access_level_id_fk" FOREIGN KEY ("access_level_id") REFERENCES "access_level"("access_level_id") ON DELETE SET NULL ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "course" ADD CONSTRAINT "course_organization_id_organization_organization_id_fk" FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "course" ADD CONSTRAINT "course_instructor_id_lms_user_user_id_fk" FOREIGN KEY ("instructor_id") REFERENCES "lms_user"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

}
