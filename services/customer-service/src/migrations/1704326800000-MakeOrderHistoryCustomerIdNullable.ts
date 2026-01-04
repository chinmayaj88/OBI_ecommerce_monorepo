import { MigrationInterface, QueryRunner, TableForeignKey } from 'typeorm';

export class MakeOrderHistoryCustomerIdNullable1704326800000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Drop the existing foreign key constraint
    const table = await queryRunner.getTable('order_history');
    const foreignKey = table?.foreignKeys.find(
      (fk) => fk.name === 'FK_2fd36f4d465f00fa874d343c421',
    );

    if (foreignKey) {
      await queryRunner.dropForeignKey('order_history', foreignKey);
    }

    // Make customerId nullable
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

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop the new foreign key
    const table = await queryRunner.getTable('order_history');
    const foreignKey = table?.foreignKeys.find(
      (fk) => fk.name === 'FK_order_history_customer',
    );

    if (foreignKey) {
      await queryRunner.dropForeignKey('order_history', foreignKey);
    }

    // Make customerId NOT NULL again
    await queryRunner.query(`
      ALTER TABLE "order_history" 
      ALTER COLUMN "customerId" SET NOT NULL;
    `);

    // Recreate original foreign key
    await queryRunner.createForeignKey(
      'order_history',
      new TableForeignKey({
        name: 'FK_2fd36f4d465f00fa874d343c421',
        columnNames: ['customerId'],
        referencedColumnNames: ['id'],
        referencedTableName: 'customers',
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    );
  }
}

