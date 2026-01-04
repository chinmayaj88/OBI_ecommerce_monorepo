/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */

import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
  Inject,
  forwardRef,
} from '@nestjs/common';
import * as amqp from 'amqplib';
import { rabbitMQConfig } from '../../config/rabbitmq.config';
import { OrderHistoryService } from '../../order-history/order-history.service';
import { CustomersService } from '../../customers/customers.service';

@Injectable()
export class RabbitMQConsumerService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMQConsumerService.name);

  private connection: amqp.Connection | null = null;

  private channel: amqp.ConfirmChannel | null = null;

  // User events config
  private readonly userEventsExchange = 'user-events';
  private readonly userRegisteredQueue = 'user.registered.queue';
  private readonly userRegisteredRoutingKey = 'user.registered';

  constructor(
    @Inject(forwardRef(() => OrderHistoryService))
    private readonly orderHistoryService: OrderHistoryService,
    @Inject(forwardRef(() => CustomersService))
    private readonly customersService: CustomersService,
  ) {}

  async onModuleInit() {
    try {
      this.connection = (await amqp.connect(rabbitMQConfig.url)) as unknown as amqp.Connection;
      if (!this.connection) {
        throw new Error('Failed to establish RabbitMQ connection');
      }
      this.channel = await (this.connection as unknown as { createConfirmChannel: () => Promise<amqp.ConfirmChannel> }).createConfirmChannel();
      if (!this.channel) {
        throw new Error('Failed to create RabbitMQ channel');
      }

      // Assert dead-letter exchange
      await this.channel!.assertExchange(rabbitMQConfig.dlx, 'topic', {
        durable: true,
      });

      // Assert dead-letter queue
      await this.channel!.assertQueue(rabbitMQConfig.dlq, {
        durable: true,
      });

      // Bind DLQ to DLX
      await this.channel!.bindQueue(
        rabbitMQConfig.dlq,
        rabbitMQConfig.dlx,
        rabbitMQConfig.routingKey,
      );

      // Assert main exchange
      await this.channel!.assertExchange(rabbitMQConfig.exchange, 'topic', {
        durable: true,
      });

      // Assert main queue with DLX configuration
      try {
        await this.channel!.assertQueue(rabbitMQConfig.queue, {
          durable: true,
          arguments: {
            'x-dead-letter-exchange': rabbitMQConfig.dlx,
            'x-dead-letter-routing-key': rabbitMQConfig.routingKey,
          },
        });
      } catch (queueError: unknown) {
        // If queue exists with different arguments, provide helpful error
        if (
          queueError &&
          typeof queueError === 'object' &&
          'code' in queueError &&
          queueError.code === 406
        ) {
          this.logger.error(
            `Queue '${rabbitMQConfig.queue}' exists with different arguments. ` +
              `Please delete it from RabbitMQ Management UI (http://localhost:15672) ` +
              `or restart RabbitMQ container to clear queues.`,
          );
        }
        throw queueError;
      }

      // Bind queue to exchange
      await this.channel!.bindQueue(
        rabbitMQConfig.queue,
        rabbitMQConfig.exchange,
        rabbitMQConfig.routingKey,
      );

      // Setup User Events Exchange and Queue
      await this.channel!.assertExchange(this.userEventsExchange, 'topic', {
        durable: true,
      });

      await this.channel!.assertQueue(this.userRegisteredQueue, {
        durable: true,
      });

      await this.channel!.bindQueue(
        this.userRegisteredQueue,
        this.userEventsExchange,
        this.userRegisteredRoutingKey,
      );

      // Consume order messages
      await this.channel!.consume(
        rabbitMQConfig.queue,
        (msg) => {
          if (msg) {
            void this.processOrderMessage(msg);
          }
        },
        {
          noAck: false, // Manual acknowledgment
        },
      );

      // Consume user registered messages
      await this.channel!.consume(
        this.userRegisteredQueue,
        (msg) => {
          if (msg) {
            void this.processUserRegisteredMessage(msg);
          }
        },
        {
          noAck: false, // Manual acknowledgment
        },
      );

      this.logger.log('RabbitMQ consumer started with DLX/DLQ support');
      this.logger.log('Listening for order.created and user.registered events');
    } catch (error) {
      this.logger.error('Failed to connect to RabbitMQ', error);
      throw error;
    }
  }

  private async processUserRegisteredMessage(msg: amqp.ConsumeMessage): Promise<void> {
    const retryCount =
      (msg.properties.headers?.['x-retry-count'] as number) || 0;

    // Define the content type
    type UserRegisteredContent = {
      userId: string;
      email: string;
      firstName: string;
      lastName: string;
      phone?: string;
      address?: string;
      createdAt: string;
    };

    // Parse content outside try block so it's accessible in catch block
    let content: UserRegisteredContent | null = null;

    try {
      content = JSON.parse(msg.content.toString()) as UserRegisteredContent;

      if (!content) {
        throw new Error('Failed to parse UserRegistered event content');
      }

      this.logger.log(
        `Processing UserRegistered event for user: ${content.userId} (attempt ${retryCount + 1})`,
      );

      // Create customer profile from event (idempotent - won't create duplicate)
      // This is the PRIMARY way customers are created in event-driven architecture
      await this.customersService.create({
        id: content.userId,
        firstName: content.firstName,
        lastName: content.lastName,
        email: content.email,
        phone: content.phone,
        address: content.address,
      });

      this.logger.log(`Successfully created customer profile for user: ${content.userId}`);

      // Acknowledge message on success
      this.channel?.ack(msg);
    } catch (error) {
      const userId = content?.userId || 'unknown';
      this.logger.error(
        `Error processing UserRegistered event (attempt ${retryCount + 1}) for user: ${userId}:`,
        error,
      );

      // Check if we should retry
      const maxRetries = 3; // Configurable
      if (retryCount < maxRetries) {
        // Exponential backoff: delay = baseDelay * 2^retryCount
        const delay = 5000 * Math.pow(2, retryCount);

        this.logger.warn(
          `Retrying UserRegistered event in ${delay}ms (attempt ${retryCount + 1}/${maxRetries})`,
        );

        // Reject and requeue with delay
        setTimeout(() => {
          if (this.channel) {
            this.channel.nack(msg, false, true);
          }
        }, delay);
      } else {
        // Max retries exceeded, send to DLQ or handle manually
        this.logger.error(
          `Max retries exceeded for UserRegistered event. Customer profile creation failed for user: ${userId}`,
        );
        // Reject without requeue - will go to DLQ if configured
        this.channel?.nack(msg, false, false);
      }
    }
  }

  private async processOrderMessage(msg: amqp.ConsumeMessage): Promise<void> {
    const retryCount =
      (msg.properties.headers?.['x-retry-count'] as number) || 0;

    try {
      const content = JSON.parse(msg.content.toString()) as {
        orderId: string;
        customerId: string;
        productId: string;
        productName: string;
        quantity: number;
        totalPrice: string;
        status: string;
        createdAt: string;
      };

      this.logger.log(
        `Processing order event (attempt ${retryCount + 1}/${rabbitMQConfig.maxRetries + 1}): ${content.orderId}`,
      );

      // Process the order event
      await this.orderHistoryService.createFromEvent(content);

      // Acknowledge message on success
      this.channel?.ack(msg);
      this.logger.log(`Successfully processed order event: ${content.orderId}`);
    } catch (error) {
      this.logger.error(
        `Error processing order event (attempt ${retryCount + 1}):`,
        error,
      );

      // Check if we should retry
      if (retryCount < rabbitMQConfig.maxRetries) {
        // Exponential backoff: delay = baseDelay * 2^retryCount
        const delay = rabbitMQConfig.retryDelay * Math.pow(2, retryCount);

        this.logger.warn(
          `Retrying message in ${delay}ms (attempt ${retryCount + 1}/${rabbitMQConfig.maxRetries})`,
        );

        // Reject and requeue with delay
        setTimeout(() => {
          if (this.channel) {
            this.channel.nack(msg, false, true);
          }
        }, delay);
      } else {
        // Max retries exceeded, send to DLQ
        this.logger.error(
          `Max retries exceeded for message. Sending to DLQ: ${rabbitMQConfig.dlq}`,
        );

        // Reject without requeue - will go to DLQ
        this.channel?.nack(msg, false, false);
      }
    }
  }

  async onModuleDestroy() {
    if (this.channel) {
      await this.channel.close();
    }
    if (this.connection) {
      await (this.connection as unknown as { close: () => Promise<void> }).close();
    }
    this.logger.log('RabbitMQ consumer connection closed');
  }
}
