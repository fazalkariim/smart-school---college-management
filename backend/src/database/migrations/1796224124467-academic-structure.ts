import { MigrationInterface, QueryRunner } from "typeorm";
import { disableTenantRls, enableTenantRls } from "../rls";

const TENANT_TABLES = ["classes", "subjects", "sections", "class_subjects", "teaching_assignments"];

export class AcademicStructure1796224124467 implements MigrationInterface {
    name = 'AcademicStructure1796224124467'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "classes" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "school_id" uuid NOT NULL, "name" character varying(50) NOT NULL, "sort_order" integer NOT NULL DEFAULT '0', CONSTRAINT "uq_classes_id_school" UNIQUE ("id", "school_id"), CONSTRAINT "PK_e207aa15404e9b2ce35910f9f7f" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_398f3990f5da4a1efda173f576" ON "classes"  ("school_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_classes_school_name" ON "classes"  ("school_id", "name") WHERE "deleted_at" IS NULL`);
        await queryRunner.query(`CREATE TABLE "subjects" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "school_id" uuid NOT NULL, "name" character varying(100) NOT NULL, "code" character varying(20), CONSTRAINT "uq_subjects_id_school" UNIQUE ("id", "school_id"), CONSTRAINT "PK_1a023685ac2b051b4e557b0b280" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_07a82eb883094a6990b914cc15" ON "subjects"  ("school_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_subjects_school_code" ON "subjects"  ("school_id", "code") WHERE "deleted_at" IS NULL AND "code" IS NOT NULL`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_subjects_school_name" ON "subjects"  ("school_id", "name") WHERE "deleted_at" IS NULL`);
        await queryRunner.query(`CREATE TABLE "class_subjects" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "school_id" uuid NOT NULL, "class_id" uuid NOT NULL, "subject_id" uuid NOT NULL, CONSTRAINT "PK_4e1ecabd8771166a29291dc09ed" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_39a598aeb6ece0be771e5ecb8c" ON "class_subjects"  ("school_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_9d8971acdcc64a1703357a0075" ON "class_subjects"  ("subject_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_class_subjects_class_subject" ON "class_subjects"  ("class_id", "subject_id") `);
        await queryRunner.query(`CREATE TABLE "sections" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "school_id" uuid NOT NULL, "class_id" uuid NOT NULL, "name" character varying(20) NOT NULL, "capacity" integer NOT NULL DEFAULT '40', "class_teacher_id" uuid, CONSTRAINT "uq_sections_id_school" UNIQUE ("id", "school_id"), CONSTRAINT "PK_f9749dd3bffd880a497d007e450" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_ff9259b86078bdc799eab2ee8e" ON "sections"  ("school_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_27db91d7369af6f181412afa99" ON "sections"  ("class_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_sections_class_name" ON "sections"  ("class_id", "name") WHERE "deleted_at" IS NULL`);
        await queryRunner.query(`CREATE TABLE "teaching_assignments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "school_id" uuid NOT NULL, "section_id" uuid NOT NULL, "subject_id" uuid NOT NULL, "teacher_id" uuid NOT NULL, CONSTRAINT "PK_baf0d10098561a9840957b512e0" PRIMARY KEY ("id"))`);
        await queryRunner.query(`CREATE INDEX "IDX_5d88d65d9552feb82d5f6e7fe0" ON "teaching_assignments"  ("school_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_41ec23a5853e01d7607405c4a8" ON "teaching_assignments"  ("subject_id") `);
        await queryRunner.query(`CREATE INDEX "IDX_7eb84b6d68b1db6cc46b5fcea9" ON "teaching_assignments"  ("teacher_id") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_teaching_section_subject" ON "teaching_assignments"  ("section_id", "subject_id") `);
        await queryRunner.query(`ALTER TABLE "users" ADD CONSTRAINT "uq_users_id_school" UNIQUE ("id", "school_id")`);
        await queryRunner.query(`ALTER TABLE "classes" ADD CONSTRAINT "FK_398f3990f5da4a1efda173f576f" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "subjects" ADD CONSTRAINT "FK_07a82eb883094a6990b914cc15e" FOREIGN KEY ("school_id") REFERENCES "schools"("id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "class_subjects" ADD CONSTRAINT "FK_1743da4c2cf3e2bb223bdd09b5c" FOREIGN KEY ("class_id", "school_id") REFERENCES "classes"("id","school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "class_subjects" ADD CONSTRAINT "FK_d923e94f028066057b2ffb07845" FOREIGN KEY ("subject_id", "school_id") REFERENCES "subjects"("id","school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "sections" ADD CONSTRAINT "FK_e7c589a4cb33ced8a35e3c368b6" FOREIGN KEY ("class_id", "school_id") REFERENCES "classes"("id","school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "sections" ADD CONSTRAINT "FK_10ec6c284deb2ba1ef977265393" FOREIGN KEY ("class_teacher_id", "school_id") REFERENCES "users"("id","school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "teaching_assignments" ADD CONSTRAINT "FK_1dfc4c09199f14915d07ed25612" FOREIGN KEY ("section_id", "school_id") REFERENCES "sections"("id","school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "teaching_assignments" ADD CONSTRAINT "FK_f02141545d12bd943658e281057" FOREIGN KEY ("subject_id", "school_id") REFERENCES "subjects"("id","school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "teaching_assignments" ADD CONSTRAINT "FK_6e41c3a3a049564ad1c8f986cbb" FOREIGN KEY ("teacher_id", "school_id") REFERENCES "users"("id","school_id") ON DELETE RESTRICT ON UPDATE NO ACTION`);

        // Row Level Security: har school sirf apna data dekh sakta hai
        for (const table of TENANT_TABLES) await enableTenantRls(queryRunner, table);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        for (const table of TENANT_TABLES) await disableTenantRls(queryRunner, table);
        await queryRunner.query(`ALTER TABLE "teaching_assignments" DROP CONSTRAINT "FK_6e41c3a3a049564ad1c8f986cbb"`);
        await queryRunner.query(`ALTER TABLE "teaching_assignments" DROP CONSTRAINT "FK_f02141545d12bd943658e281057"`);
        await queryRunner.query(`ALTER TABLE "teaching_assignments" DROP CONSTRAINT "FK_1dfc4c09199f14915d07ed25612"`);
        await queryRunner.query(`ALTER TABLE "sections" DROP CONSTRAINT "FK_10ec6c284deb2ba1ef977265393"`);
        await queryRunner.query(`ALTER TABLE "sections" DROP CONSTRAINT "FK_e7c589a4cb33ced8a35e3c368b6"`);
        await queryRunner.query(`ALTER TABLE "class_subjects" DROP CONSTRAINT "FK_d923e94f028066057b2ffb07845"`);
        await queryRunner.query(`ALTER TABLE "class_subjects" DROP CONSTRAINT "FK_1743da4c2cf3e2bb223bdd09b5c"`);
        await queryRunner.query(`ALTER TABLE "subjects" DROP CONSTRAINT "FK_07a82eb883094a6990b914cc15e"`);
        await queryRunner.query(`ALTER TABLE "classes" DROP CONSTRAINT "FK_398f3990f5da4a1efda173f576f"`);
        await queryRunner.query(`ALTER TABLE "users" DROP CONSTRAINT "uq_users_id_school"`);
        await queryRunner.query(`DROP INDEX "public"."uq_teaching_section_subject"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_7eb84b6d68b1db6cc46b5fcea9"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_41ec23a5853e01d7607405c4a8"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_5d88d65d9552feb82d5f6e7fe0"`);
        await queryRunner.query(`DROP TABLE "teaching_assignments"`);
        await queryRunner.query(`DROP INDEX "public"."uq_sections_class_name"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_27db91d7369af6f181412afa99"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ff9259b86078bdc799eab2ee8e"`);
        await queryRunner.query(`DROP TABLE "sections"`);
        await queryRunner.query(`DROP INDEX "public"."uq_class_subjects_class_subject"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_9d8971acdcc64a1703357a0075"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_39a598aeb6ece0be771e5ecb8c"`);
        await queryRunner.query(`DROP TABLE "class_subjects"`);
        await queryRunner.query(`DROP INDEX "public"."uq_subjects_school_name"`);
        await queryRunner.query(`DROP INDEX "public"."uq_subjects_school_code"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_07a82eb883094a6990b914cc15"`);
        await queryRunner.query(`DROP TABLE "subjects"`);
        await queryRunner.query(`DROP INDEX "public"."uq_classes_school_name"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_398f3990f5da4a1efda173f576"`);
        await queryRunner.query(`DROP TABLE "classes"`);
    }

}
