import { MigrationInterface, QueryRunner } from "typeorm";

export class Init1796217904023 implements MigrationInterface {
    name = 'Init1796217904023'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TYPE "public"."schools_status_enum" AS ENUM('active', 'inactive', 'suspended')`);
        await queryRunner.query(`CREATE TABLE "schools" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP NOT NULL DEFAULT now(), "updated_at" TIMESTAMP NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP, "code" character varying(30) NOT NULL, "name" character varying(150) NOT NULL, "slug" character varying(100), "status" "public"."schools_status_enum" NOT NULL DEFAULT 'active', "student_limit" integer NOT NULL DEFAULT '40', "monthly_rent" numeric(12,2) NOT NULL DEFAULT '0', "yearly_rent" numeric(12,2) NOT NULL DEFAULT '0', "branding" jsonb NOT NULL DEFAULT '{}', "premium_features" jsonb NOT NULL DEFAULT '{}', CONSTRAINT "UQ_35e8277da52a915513e3ece8cf9" UNIQUE ("code"), CONSTRAINT "UQ_150b12170135ff067a24ea270dc" UNIQUE ("slug"), CONSTRAINT "PK_95b932e47ac129dd8e23a0db548" PRIMARY KEY ("id"))`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP TABLE "schools"`);
        await queryRunner.query(`DROP TYPE "public"."schools_status_enum"`);
    }

}
