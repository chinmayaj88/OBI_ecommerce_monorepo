import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // Global validation pipe
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Enable CORS
  app.enableCors();

  // Swagger configuration
  const config = new DocumentBuilder()
    .setTitle('Product & Order Management API')
    .setDescription(
      'Manages products and orders. Provides CRUD operations for products and order creation. Publishes OrderCreated events to RabbitMQ when orders are placed.',
    )
    .setVersion('1.0')
    .addServer('http://localhost:3001', 'Development server')
    .addTag('products', 'Product management endpoints (CRUD operations)')
    .addTag('orders', 'Order management endpoints (create, view, update orders)')
    .addTag('health', 'Health check endpoints')
    .addBearerAuth(
      {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter JWT token for authenticated requests',
      },
      'JWT-auth',
    )
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api', app, document, {
    customSiteTitle: 'Product & Order API Docs',
    customCss: '.swagger-ui .topbar { display: none }',
  });

  const port = process.env.PORT ?? 3001;
  await app.listen(port);
  console.log(
    `Product & Order Service is running on: http://localhost:${port}`,
  );
  console.log(`Swagger documentation: http://localhost:${port}/api`);
}
void bootstrap();
