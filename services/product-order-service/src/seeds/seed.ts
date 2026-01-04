import { DataSource } from 'typeorm';
import { Product } from '../entities/product.entity';
import { Order } from '../entities/order.entity';

export async function seedDatabase(dataSource: DataSource): Promise<void> {
  const productRepository = dataSource.getRepository(Product);
  const orderRepository = dataSource.getRepository(Order);

  // Clear existing data
  // Delete in order to respect foreign key constraints (orders first, then products)
  await dataSource.query('DELETE FROM "orders"');
  await dataSource.query('DELETE FROM "products"');

  // Seed products
  const products = [
    {
      name: 'Laptop',
      description: 'High-performance laptop with 16GB RAM and 512GB SSD',
      price: 999.99,
      stock: 50,
      category: 'Electronics',
    },
    {
      name: 'Smartphone',
      description: 'Latest smartphone with 128GB storage',
      price: 699.99,
      stock: 100,
      category: 'Electronics',
    },
    {
      name: 'Headphones',
      description: 'Wireless noise-cancelling headphones',
      price: 199.99,
      stock: 75,
      category: 'Electronics',
    },
    {
      name: 'Desk Chair',
      description: 'Ergonomic office chair',
      price: 299.99,
      stock: 30,
      category: 'Furniture',
    },
    {
      name: 'Monitor',
      description: '27-inch 4K monitor',
      price: 449.99,
      stock: 40,
      category: 'Electronics',
    },
  ];

  const savedProducts = await productRepository.save(products);

  console.log(`✅ Seeded ${savedProducts.length} products`);

  // Seed sample orders (optional - requires customer IDs)
  // Note: In a real scenario, you'd need valid customer IDs from customer service
  // For demonstration, we'll skip orders or use placeholder UUIDs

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
