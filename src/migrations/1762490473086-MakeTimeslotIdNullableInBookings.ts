import { MigrationInterface, QueryRunner } from "typeorm";

export class MakeTimeslotIdNullableInBookings1762490473086 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
    }

}
