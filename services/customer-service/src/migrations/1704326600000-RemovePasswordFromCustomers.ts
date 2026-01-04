import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class RemovePasswordFromCustomers1704326600000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Check if password column exists before dropping it
    const table = await queryRunner.getTable('customers');
    const passwordColumn = table?.findColumnByName('password');

    if (passwordColumn) {
      await queryRunner.dropColumn('customers', 'password');
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Re-add password column if needed to rollback
    await queryRunner.addColumn(
      'customers',
      new TableColumn({
        name: 'password',
        type: 'varchar',
        length: '255',
        isNullable: true,
      }),
    );
  }
}

