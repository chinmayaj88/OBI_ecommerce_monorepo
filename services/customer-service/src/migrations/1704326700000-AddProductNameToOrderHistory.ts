import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddProductNameToOrderHistory1704326700000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('order_history');
    const productNameColumn = table?.columns.find(
      (column) => column.name === 'productName',
    );
    if (!productNameColumn) {
      await queryRunner.addColumn(
        'order_history',
        new TableColumn({
          name: 'productName',
          type: 'varchar',
          length: '255',
          isNullable: true, // Made nullable to match entity definition
        }),
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    const table = await queryRunner.getTable('order_history');
    const productNameColumn = table?.columns.find(
      (column) => column.name === 'productName',
    );
    if (productNameColumn) {
      await queryRunner.dropColumn('order_history', 'productName');
    }
  }
}

