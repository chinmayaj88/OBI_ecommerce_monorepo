import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { OrdersService } from './orders.service';
import { OrdersController } from './orders.controller';
import { Order } from '../entities/order.entity';
import { Product } from '../entities/product.entity';
import { ProductsModule } from '../products/products.module';
import { CommonModule } from '../common/common.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, Product]),
    ProductsModule,
    CommonModule, // For RabbitMQ event publishing
  ],
  controllers: [OrdersController],
  providers: [OrdersService],
})
export class OrdersModule {}
