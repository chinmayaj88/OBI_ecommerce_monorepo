import { DataSource } from 'typeorm';
import { User } from '../entities/user.entity';
import * as bcrypt from 'bcrypt';

export async function seedDatabase(dataSource: DataSource): Promise<void> {
  const userRepository = dataSource.getRepository(User);

  // Clear existing data
  await userRepository.clear();

  // Seed users (auth-only data)
  // Note: Customer profiles will be created in customer-service via UserRegistered events
  const users = [
    {
      email: 'john.doe@example.com',
      password: await bcrypt.hash('password123', 10),
    },
    {
      email: 'jane.smith@example.com',
      password: await bcrypt.hash('password123', 10),
    },
    {
      email: 'bob.johnson@example.com',
      password: await bcrypt.hash('password123', 10),
    },
    {
      email: 'alice.williams@example.com',
      password: await bcrypt.hash('password123', 10),
    },
    {
      email: 'charlie.brown@example.com',
      password: await bcrypt.hash('password123', 10),
    },
  ];

  const savedUsers = await userRepository.save(users);

  console.log(`✅ Seeded ${savedUsers.length} users in auth_db`);
  console.log('📝 Note: Customer profiles should be created in customer_db via UserRegistered events');
  console.log('   For testing, you may need to manually create customer profiles or trigger registration');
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

