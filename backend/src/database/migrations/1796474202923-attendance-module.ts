import { MigrationInterface, QueryRunner } from "typeorm";
import { disableTenantRls, enableTenantRls } from "../rls";

export class AttendanceModule1796474202923 implements MigrationInterface {
    name = 'AttendanceModule1796474202923'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."attendance_records_status_enum" AS ENUM('PRESENT', 'ABSENT', 'LATE', 'LEAVE')`);
        await queryRunner.query(`CREATE TABLE "attendance_records" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "school_id" uuid NOT NULL, "student_id" uuid NOT NULL, "section_id" uuid NOT NULL, "attendance_date" date NOT NULL, "status" "public"."attendance_records_status_enum" NOT NULL, "note" character varying(200), "marked_by_id" uuid NOT NULL, CONSTRAINT "uq_attendance_student_date" UNIQUE ("student_id", "attendance_date"), CONSTRAINT "PK_946920332f5bc9efad3f3023b96" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_5ade718880c9f245516bc1014a" ON "attendance_records"  ("school_id") `);
        await queryRunner.query(`CREATE INDEX "idx_attendance_school_section_date" ON "attendance_records"  ("school_id", "section_id", "attendance_date") `);
        await queryRunner.query(`ALTER TABLE "attendance_records" ADD CONSTRAINT "FK_f2021722c22ff3e93b1dd411119" FOREIGN KEY ("student_id", "school_id") REFERENCES "students"("id","school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "attendance_records" ADD CONSTRAINT "FK_2b2a42a8968f2b61648bf0738d6" FOREIGN KEY ("section_id", "school_id") REFERENCES "sections"("id","school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "attendance_records" ADD CONSTRAINT "FK_2fbc0e6f9db1cab642787e323ff" FOREIGN KEY ("marked_by_id", "school_id") REFERENCES "users"("id","school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);

        // Row Level Security: har school sirf apna data dekh sakta hai
        await enableTenantRls(queryRunner, "attendance_records");
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await disableTenantRls(queryRunner, "attendance_records");
        await queryRunner.query(`ALTER TABLE "attendance_records" DROP CONSTRAINT "FK_2fbc0e6f9db1cab642787e323ff"`);
        await queryRunner.query(`ALTER TABLE "attendance_records" DROP CONSTRAINT "FK_2b2a42a8968f2b61648bf0738d6"`);
        await queryRunner.query(`ALTER TABLE "attendance_records" DROP CONSTRAINT "FK_f2021722c22ff3e93b1dd411119"`);
        await queryRunner.query(`DROP INDEX "public"."idx_attendance_school_section_date"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5ade718880c9f245516bc1014a"`);
        await queryRunner.query(`DROP TABLE "attendance_records"`);
        await queryRunner.query(`DROP TYPE "public"."attendance_records_status_enum"`);
    }

}
