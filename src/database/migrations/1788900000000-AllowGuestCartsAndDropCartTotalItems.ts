import { MigrationInterface, QueryRunner } from 'typeorm';

export class AllowGuestCartsAndDropCartTotalItems1788900000000 implements MigrationInterface {
  name = 'AllowGuestCartsAndDropCartTotalItems1788900000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "cart" DROP COLUMN "total_items"`);
    await queryRunner.query(`ALTER TABLE "cart" ALTER COLUMN "customer_id" DROP NOT NULL`);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "cart" ALTER COLUMN "customer_id" SET NOT NULL`,
    );
    await queryRunner.query(`ALTER TABLE "cart" ADD "total_items" integer NOT NULL DEFAULT 0`);
  }
}
