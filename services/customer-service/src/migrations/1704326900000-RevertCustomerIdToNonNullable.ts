import { MigrationInterface, QueryRunner, TableForeignKey } from 'typeorm';

export class RevertCustomerIdToNonNullable1704326900000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop the existing foreign key constraint
    const table = await queryRunner.getTable('order_history');
    const foreignKey = table?.foreignKeys.find(
      (fk) => fk.columnNames.indexOf('customerId') !== -1,
    );

    if (foreignKey) {
      await queryRunner.dropForeignKey('order_history', foreignKey);
    }

    // First, ensure all existing records have a customerId (set to a default if needed)
    // This is a safety check - in practice, all records should have customerId
    await queryRunner.query(`
      UPDATE "order_history" 
      SET "customerId" = (
        SELECT id FROM "customers" LIMIT 1
      )
      WHERE "customerId" IS NULL;
    `);

    // Make customerId NOT NULL again
    await queryRunner.query(`
      ALTER TABLE "order_history" 
      ALTER COLUMN "customerId" SET NOT NULL;
    `);

    // Recreate foreign key with ON DELETE RESTRICT (enforce referential integrity)
    await queryRunner.createForeignKey(
      'order_history',
      new TableForeignKey({
        name: 'FK_order_history_customer',
        columnNames: ['customerId'],
        referencedColumnNames: ['id'],
        referencedTableName: 'customers',
        onDelete: 'RESTRICT', // Prevent deletion of customer with orders
        onUpdate: 'CASCADE',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop the foreign key
    const table = await queryRunner.getTable('order_history');
    const foreignKey = table?.foreignKeys.find(
      (fk) => fk.name === 'FK_order_history_customer',
    );

    if (foreignKey) {
      await queryRunner.dropForeignKey('order_history', foreignKey);
    }

    // Make customerId nullable again
    await queryRunner.query(`
      ALTER TABLE "order_history" 
      ALTER COLUMN "customerId" DROP NOT NULL;
    `);

    // Recreate foreign key with ON DELETE SET NULL
    await queryRunner.createForeignKey(
      'order_history',
      new TableForeignKey({
        name: 'FK_order_history_customer',
        columnNames: ['customerId'],
        referencedColumnNames: ['id'],
        referencedTableName: 'customers',
        onDelete: 'SET NULL',
        onUpdate: 'CASCADE',
      }),
    );
  }
}

