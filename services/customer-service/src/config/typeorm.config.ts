import { DataSource, DataSourceOptions } from 'typeorm';
import { config } from 'dotenv';
import { Customer } from '../entities/customer.entity';
import { OrderHistory } from '../entities/order-history.entity';

config();

export const typeOrmConfig: DataSourceOptions = {
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432', 10),
  username: process.env.DB_USERNAME || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'customer_db',
  entities: [Customer, OrderHistory],
  migrations: [__dirname + '/../migrations/*{.ts,.js}'],
  synchronize: process.env.NODE_ENV !== 'production', // Auto-sync in dev, use migrations in prod
  logging: process.env.NODE_ENV === 'development',
};

export default new DataSource(typeOrmConfig);
