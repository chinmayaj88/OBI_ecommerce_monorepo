import { DataSource } from 'typeorm';
import { Customer } from '../entities/customer.entity';
import { OrderHistory } from '../entities/order-history.entity';

export async function seedDatabase(dataSource: DataSource): Promise<void> {
  const customerRepository = dataSource.getRepository(Customer);
  const orderHistoryRepository = dataSource.getRepository(OrderHistory);

  // Clear existing data
  // Delete in order to respect foreign key constraints (order_history first, then customers)
  await dataSource.query('DELETE FROM "order_history"');
  await dataSource.query('DELETE FROM "customers"');

  // Seed customers
  // NOTE: In production, customers are created automatically via UserRegistered events from auth-service.
  // This seed is for testing/development only.
  // 
  // IMPORTANT: For proper ID sync, you should:
  // 1. Seed auth-service first (creates Users with UUIDs)
  // 2. Query auth_db to get actual User IDs
  // 3. Use those IDs here, OR
  // 4. Just seed without IDs and let them auto-generate (won't match auth_db, but fine for testing)
  //
  // For now, we'll seed without IDs - they'll be auto-generated UUIDs.
  // In a real scenario, customers would be created via UserRegistered RabbitMQ events.
  const customers = [
    {
      firstName: 'John',
      lastName: 'Doe',
      email: 'john.doe@example.com',
      phone: '+1234567890',
      address: '123 Main St, City, Country',
    },
    {
      firstName: 'Jane',
      lastName: 'Smith',
      email: 'jane.smith@example.com',
      phone: '+0987654321',
      address: '456 Oak Ave, City, Country',
    },
    {
      firstName: 'Bob',
      lastName: 'Johnson',
      email: 'bob.johnson@example.com',
      phone: '+1122334455',
      address: '789 Pine Rd, City, Country',
    },
    {
      firstName: 'Alice',
      lastName: 'Williams',
      email: 'alice.williams@example.com',
      phone: '+5566778899',
      address: '321 Elm St, City, Country',
    },
    {
      firstName: 'Charlie',
      lastName: 'Brown',
      email: 'charlie.brown@example.com',
      phone: '+9988776655',
      address: '654 Maple Dr, City, Country',
    },
  ];

  const savedCustomers = await customerRepository.save(customers);

  console.log(`✅ Seeded ${savedCustomers.length} customers`);
  console.log('⚠️  Note: Customer IDs are auto-generated and may not match User IDs from auth_db');
  console.log('   In production, customers are created via UserRegistered events from auth-service');

  // Note: Order history will be created automatically when orders are created
  // via RabbitMQ events. We don't seed order history here as it should come
  // from the Product & Order Service through events.

  console.log('✅ Database seeding completed');
}

// Run seeding if called directly

if (require.main === module) {
  // eslint-disable-next-line @typescript-eslint/no-require-imports, @typescript-eslint/no-unsafe-assignment
  const typeormConfig = require('../config/typeorm.config');
  // eslint-disable-next-line @typescript-eslint/no-unsafe-member-access
  const dataSource = typeormConfig.default as DataSource;
  dataSource
    .initialize()
    .then(async () => {
      await seedDatabase(dataSource);
      await dataSource.destroy();
      process.exit(0);
    })
    .catch((error) => {
      console.error('Error seeding database:', error);
      process.exit(1);
    });
}
