import { MigrationInterface, QueryRunner } from "typeorm";
import { disableTenantRls, enableTenantRls } from "../rls";

const TENANT_TABLES = ["students", "student_parents", "school_counters"];

export class StudentsModule1796293000458 implements MigrationInterface {
    name = 'StudentsModule1796293000458'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "school_counters" ("school_id" uuid NOT NULL, "name" character varying(50) NOT NULL, "value" integer NOT NULL DEFAULT '0', CONSTRAINT "PK_71cec0ffd284d0ea404be6285fa" PRIMARY KEY ("school_id", "name"))`);
        await queryRunner.query(`CREATE TYPE "public"."students_gender_enum" AS ENUM('MALE', 'FEMALE', 'OTHER')`);
        await queryRunner.query(`CREATE TYPE "public"."students_status_enum" AS ENUM('ACTIVE', 'LEFT', 'GRADUATED')`);
        await queryRunner.query(`CREATE TABLE "students" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "school_id" uuid NOT NULL, "admission_no" character varying(30) NOT NULL, "full_name" character varying(150) NOT NULL, "father_name" character varying(150), "gender" "public"."students_gender_enum" NOT NULL, "date_of_birth" date, "admission_date" date NOT NULL DEFAULT ('now'::text)::date, "phone" character varying(30), "address" character varying(300), "status" "public"."students_status_enum" NOT NULL DEFAULT 'ACTIVE', "section_id" uuid, CONSTRAINT "uq_students_id_school" UNIQUE ("id", "school_id"), CONSTRAINT "PK_7d7f07271ad4ce999880713f05e" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_aa8edc7905ad764f8592456964" ON "students"  ("school_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_3e1663d65a2373870a2511d6dc" ON "students"  ("section_id") `);
        await queryRunner.query(`CREATE INDEX "idx_students_school_status" ON "students"  ("school_id", "status") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_students_school_admission_no" ON "students"  ("school_id", "admission_no") WHERE "deleted_at" IS NULL`);
        await queryRunner.query(`CREATE TYPE "public"."student_parents_relation_enum" AS ENUM('FATHER', 'MOTHER', 'GUARDIAN', 'OTHER')`);
        await queryRunner.query(`CREATE TABLE "student_parents" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "school_id" uuid NOT NULL, "student_id" uuid NOT NULL, "parent_user_id" uuid NOT NULL, "relation" "public"."student_parents_relation_enum" NOT NULL, CONSTRAINT "PK_3f3fbf0307e277adf3e90495435" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_a9389bdaf2cec9ebfc85ddf185" ON "student_parents"  ("school_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_32baf013271eee1ff388098280" ON "student_parents"  ("parent_user_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_student_parents_student_parent" ON "student_parents"  ("student_id", "parent_user_id") `);
        await queryRunner.query(`ALTER TABLE "school_counters" ADD CONSTRAINT "FK_66440f3b3f884834729ff063e7b" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "students" ADD CONSTRAINT "FK_aa8edc7905ad764f85924569647" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "students" ADD CONSTRAINT "FK_8fb6b8769c569ded3c9e4b8b1a7" FOREIGN KEY ("section_id", "school_id") REFERENCES "sections"("id","school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "student_parents" ADD CONSTRAINT "FK_56b2c13f2029fdfbeda7868f5f5" FOREIGN KEY ("student_id", "school_id") REFERENCES "students"("id","school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "student_parents" ADD CONSTRAINT "FK_b25cc15ff29110a5fbe06812c8d" FOREIGN KEY ("parent_user_id", "school_id") REFERENCES "users"("id","school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);

        // Row Level Security: har school sirf apna data dekh sakta hai
        for (const table of TENANT_TABLES) await enableTenantRls(queryRunner, table);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        for (const table of TENANT_TABLES) await disableTenantRls(queryRunner, table);
        await queryRunner.query(`ALTER TABLE "student_parents" DROP CONSTRAINT "FK_b25cc15ff29110a5fbe06812c8d"`);
        await queryRunner.query(`ALTER TABLE "student_parents" DROP CONSTRAINT "FK_56b2c13f2029fdfbeda7868f5f5"`);
        await queryRunner.query(`ALTER TABLE "students" DROP CONSTRAINT "FK_8fb6b8769c569ded3c9e4b8b1a7"`);
        await queryRunner.query(`ALTER TABLE "students" DROP CONSTRAINT "FK_aa8edc7905ad764f85924569647"`);
        await queryRunner.query(`ALTER TABLE "school_counters" DROP CONSTRAINT "FK_66440f3b3f884834729ff063e7b"`);
        await queryRunner.query(`DROP INDEX "public"."uq_student_parents_student_parent"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_32baf013271eee1ff388098280"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_a9389bdaf2cec9ebfc85ddf185"`);
        await queryRunner.query(`DROP TABLE "student_parents"`);
        await queryRunner.query(`DROP TYPE "public"."student_parents_relation_enum"`);
        await queryRunner.query(`DROP INDEX "public"."uq_students_school_admission_no"`);
        await queryRunner.query(`DROP INDEX "public"."idx_students_school_status"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_3e1663d65a2373870a2511d6dc"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_aa8edc7905ad764f8592456964"`);
        await queryRunner.query(`DROP TABLE "students"`);
        await queryRunner.query(`DROP TYPE "public"."students_status_enum"`);
        await queryRunner.query(`DROP TYPE "public"."students_gender_enum"`);
        await queryRunner.query(`DROP TABLE "school_counters"`);
    }

}
