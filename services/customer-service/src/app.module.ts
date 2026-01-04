import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { CustomersModule } from './customers/customers.module';
import { OrderHistoryModule } from './order-history/order-history.module';
import { CommonModule } from './common/common.module';
import { HealthModule } from './health/health.module';
import { typeOrmConfig } from './config/typeorm.config';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    TypeOrmModule.forRoot(typeOrmConfig),
    CustomersModule,
    OrderHistoryModule,
    CommonModule, // Load CommonModule after OrderHistoryModule to avoid circular dependency
    HealthModule,
  ],
})
export class AppModule {}
