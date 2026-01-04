export const rabbitMQConfig = {
  url: process.env.RABBITMQ_URL || 'amqp://guest:guest@localhost:5672',
  exchange: process.env.RABBITMQ_EXCHANGE || 'user-events',
  routingKey: process.env.RABBITMQ_ROUTING_KEY || 'user.registered',
};

