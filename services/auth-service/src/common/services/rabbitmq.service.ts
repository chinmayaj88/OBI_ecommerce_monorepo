import {
  Injectable,
  OnModuleInit,
  OnModuleDestroy,
  Logger,
} from '@nestjs/common';
import * as amqp from 'amqplib';
import { rabbitMQConfig } from '../../config/rabbitmq.config';

@Injectable()
export class RabbitMQService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RabbitMQService.name);
  private connection: amqp.Connection | null = null;
  private channel: amqp.ConfirmChannel | null = null;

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

      // Assert exchange
      await this.channel!.assertExchange(rabbitMQConfig.exchange, 'topic', {
        durable: true,
      });

      this.logger.log('RabbitMQ connection established');
    } catch (error) {
      this.logger.error('Failed to connect to RabbitMQ', error);
      // Don't throw - allow service to start even if RabbitMQ is down
    }
  }

  async onModuleDestroy() {
    if (this.channel) {
      await this.channel.close();
    }
    if (this.connection) {
      await (this.connection as unknown as { close: () => Promise<void> }).close();
    }
    this.logger.log('RabbitMQ connection closed');
  }

  async publishUserRegistered(userId: string, email: string, firstName: string, lastName: string, phone?: string, address?: string): Promise<void> {
    if (!this.channel) {
      this.logger.warn('RabbitMQ channel not available, skipping event publish');
      return;
    }

    try {
      const message = {
        userId,
        email,
        firstName,
        lastName,
        phone,
        address,
        createdAt: new Date().toISOString(),
      };

      const messageBuffer = Buffer.from(JSON.stringify(message));
      const published = await new Promise<boolean>((resolve) => {
        if (!this.channel) {
          resolve(false);
          return;
        }
        this.channel.publish(
          rabbitMQConfig.exchange,
          rabbitMQConfig.routingKey,
          messageBuffer,
          { persistent: true },
          (err) => {
            if (err) {
              this.logger.error('Error publishing UserRegistered event', err);
              resolve(false);
            } else {
              resolve(true);
            }
          },
        );
      });

      if (published) {
        this.logger.log(`UserRegistered event published for user: ${userId}`);
      }
    } catch (error) {
      this.logger.error('Error publishing UserRegistered event', error);
    }
  }
}

