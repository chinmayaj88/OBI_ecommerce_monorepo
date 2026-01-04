/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-unsafe-call */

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

      this.logger.log('RabbitMQ connection established with DLX/DLQ');
    } catch (error) {
      this.logger.error('Failed to connect to RabbitMQ', error);
      throw error;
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

  async publishEvent(routingKey: string, message: unknown): Promise<boolean> {
    if (!this.channel) {
      throw new Error('RabbitMQ channel not initialized');
    }

    try {
      const messageBuffer = Buffer.from(JSON.stringify(message));
      const published = await new Promise<boolean>((resolve) => {
        if (!this.channel) {
          resolve(false);
          return;
        }
        const result = this.channel.publish(
          rabbitMQConfig.exchange,
          routingKey,
          messageBuffer,
          {
            persistent: true,
          },
          (err) => {
            if (err) {
              this.logger.error(`Error publishing event: ${routingKey}`, err);
              resolve(false);
            } else {
              resolve(true);
            }
          },
        );
        if (!result) {
          resolve(false);
        }
      });

      if (published) {
        this.logger.log(`Event published: ${routingKey}`, message);
      } else {
        this.logger.warn(`Failed to publish event: ${routingKey}`);
      }

      return published;
    } catch (error) {
      this.logger.error(`Error publishing event: ${routingKey}`, error);
      throw error;
    }
  }
}
