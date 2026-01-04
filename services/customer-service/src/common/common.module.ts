import { Module, Global, forwardRef } from '@nestjs/common';
import { RabbitMQConsumerService } from './services/rabbitmq-consumer.service';
import { OrderHistoryModule } from '../order-history/order-history.module';
import { CustomersModule } from '../customers/customers.module';

@Global()
@Module({
  imports: [
    forwardRef(() => OrderHistoryModule),
    forwardRef(() => CustomersModule),
  ],
  providers: [RabbitMQConsumerService],
  exports: [RabbitMQConsumerService],
})
export class CommonModule {}
