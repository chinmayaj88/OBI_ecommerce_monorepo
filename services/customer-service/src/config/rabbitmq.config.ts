export const rabbitMQConfig = {
  url: process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672',
  exchange: process.env.RABBITMQ_EXCHANGE || 'order-events',
  queue: process.env.RABBITMQ_QUEUE || 'order.created.queue',
  routingKey: process.env.RABBITMQ_ROUTING_KEY || 'order.created',
  dlx: process.env.RABBITMQ_DLX || 'order-events-dlx',
  dlq: process.env.RABBITMQ_DLQ || 'order.created.dlq',
  maxRetries: parseInt(process.env.RABBITMQ_MAX_RETRIES || '3', 10),
  retryDelay: parseInt(process.env.RABBITMQ_RETRY_DELAY || '5000', 10),
};
