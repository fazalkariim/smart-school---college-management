import { MigrationInterface, QueryRunner } from "typeorm";
import { disableTenantRls, enableTenantRls } from "../rls";

export class UsersRls1796219544189 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        await enableTenantRls(queryRunner, "users");
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await disableTenantRls(queryRunner, "users");
    }

}
