import {
  MigrationInterface,
  QueryRunner,
  Table,
  TableForeignKey,
  TableUnique,
  TableIndex,
} from 'typeorm';

export class CreateInitialSchema1704326400000 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create customers table
    await queryRunner.createTable(
      new Table({
        name: 'customers',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'firstName',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'lastName',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'email',
            type: 'varchar',
            length: '255',
            isUnique: true,
          },
          {
            name: 'phone',
            type: 'varchar',
            length: '20',
            isNullable: true,
          },
          {
            name: 'address',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'updatedAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            onUpdate: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Create order_history table
    await queryRunner.createTable(
      new Table({
        name: 'order_history',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'orderId',
            type: 'uuid',
            isUnique: true, // For idempotency
          },
          {
            name: 'customerId',
            type: 'uuid',
          },
          {
            name: 'productId',
            type: 'uuid',
          },
          {
            name: 'quantity',
            type: 'int',
          },
          {
            name: 'totalPrice',
            type: 'decimal',
            precision: 10,
            scale: 2,
          },
          {
            name: 'status',
            type: 'enum',
            enum: ['pending', 'confirmed', 'shipped', 'delivered', 'cancelled'],
            default: "'pending'",
          },
          {
            name: 'createdAt',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
        ],
      }),
      true,
    );

    // Create foreign key for order_history -> customers
    await queryRunner.createForeignKey(
      'order_history',
      new TableForeignKey({
        columnNames: ['customerId'],
        referencedColumnNames: ['id'],
        referencedTableName: 'customers',
        onDelete: 'RESTRICT',
        onUpdate: 'CASCADE',
      }),
    );

    // Create unique constraint on orderId for idempotency
    await queryRunner.createUniqueConstraint(
      'order_history',
      new TableUnique({
        name: 'UQ_ORDER_HISTORY_ORDER_ID',
        columnNames: ['orderId'],
      }),
    );

    // Create indexes
    await queryRunner.createIndex(
      'customers',
      new TableIndex({
        name: 'IDX_CUSTOMERS_EMAIL',
        columnNames: ['email'],
      }),
    );

    await queryRunner.createIndex(
      'order_history',
      new TableIndex({
        name: 'IDX_ORDER_HISTORY_CUSTOMER',
        columnNames: ['customerId'],
      }),
    );

    await queryRunner.createIndex(
      'order_history',
      new TableIndex({
        name: 'IDX_ORDER_HISTORY_ORDER_ID',
        columnNames: ['orderId'],
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign keys
    const orderHistoryTable = await queryRunner.getTable('order_history');
    const foreignKey = orderHistoryTable?.foreignKeys.find(
      (fk) => fk.columnNames.indexOf('customerId') !== -1,
    );
    if (foreignKey) {
      await queryRunner.dropForeignKey('order_history', foreignKey);
    }

    // Drop unique constraints
    await queryRunner.dropUniqueConstraint(
      'order_history',
      'UQ_ORDER_HISTORY_ORDER_ID',
    );

    // Drop indexes
    await queryRunner.dropIndex('order_history', 'IDX_ORDER_HISTORY_ORDER_ID');
    await queryRunner.dropIndex('order_history', 'IDX_ORDER_HISTORY_CUSTOMER');
    await queryRunner.dropIndex('customers', 'IDX_CUSTOMERS_EMAIL');

    // Drop tables
    await queryRunner.dropTable('order_history');
    await queryRunner.dropTable('customers');
  }
}
