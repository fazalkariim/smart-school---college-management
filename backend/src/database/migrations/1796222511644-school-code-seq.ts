import { MigrationInterface, QueryRunner } from "typeorm";

export class SchoolCodeSeq1796222511644 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Seed me SCH-0001 aur SCH-0002 hain, is liye nayi schools SCH-0003 se shuru
        await queryRunner.query(`CREATE SEQUENCE IF NOT EXISTS "school_code_seq" START WITH 3 INCREMENT BY 1`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP SEQUENCE IF EXISTS "school_code_seq"`);
    }

}
