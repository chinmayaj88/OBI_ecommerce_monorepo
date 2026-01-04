import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Order, OrderStatus } from '../entities/order.entity';
import { Product } from '../entities/product.entity';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderDto } from './dto/update-order.dto';
import { ProductsService } from '../products/products.service';
import { RabbitMQService } from '../common/services/rabbitmq.service';
import { rabbitMQConfig } from '../config/rabbitmq.config';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    private readonly productsService: ProductsService,
    private readonly rabbitMQService: RabbitMQService,
    private readonly dataSource: DataSource,
  ) {}

  async create(createOrderDto: CreateOrderDto): Promise<Order> {
    // EVENT-DRIVEN ARCHITECTURE: No synchronous customer validation
    // We accept eventual consistency - customer profile will be created/validated
    // asynchronously via events. The order is created with the customerId, and
    // Customer Service will handle validation when processing OrderCreated event.
    // This ensures loose coupling and better resilience.

    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Verify product exists
      const product = await this.productRepository.findOne({
        where: { id: createOrderDto.productId },
      });

      if (!product) {
        throw new NotFoundException(
          `Product with ID ${createOrderDto.productId} not found`,
        );
      }

      // Check stock availability
      if (product.stock < createOrderDto.quantity) {
        throw new BadRequestException(
          `Insufficient stock. Available: ${product.stock}, Requested: ${createOrderDto.quantity}`,
        );
      }

      // Calculate total price
      const totalPrice = product.price * createOrderDto.quantity;

      // Create order
      const order = this.orderRepository.create({
        customerId: createOrderDto.customerId,
        productId: createOrderDto.productId,
        quantity: createOrderDto.quantity,
        totalPrice,
        status: OrderStatus.PENDING,
      });

      // Update product stock
      product.stock -= createOrderDto.quantity;

      // Save order and product in transaction
      await queryRunner.manager.save(order);
      await queryRunner.manager.save(product);

      await queryRunner.commitTransaction();

      // Reload order with product relation
      const savedOrder = await this.orderRepository.findOne({
        where: { id: order.id },
        relations: ['product'],
      });

      if (!savedOrder) {
        throw new Error('Failed to retrieve created order');
      }

      // Publish event asynchronously (don't fail order creation if event fails)
      try {
        await this.rabbitMQService.publishEvent(rabbitMQConfig.routingKey, {
          orderId: savedOrder.id,
          customerId: savedOrder.customerId,
          productId: savedOrder.productId,
          productName: savedOrder.product?.name || 'Unknown Product',
          quantity: savedOrder.quantity,
          totalPrice: savedOrder.totalPrice.toString(),
          status: savedOrder.status,
          createdAt: savedOrder.createdAt,
        });
      } catch (error) {
        // Log error but don't fail the order creation
        console.error('Failed to publish order event:', error);
      }

      return savedOrder;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findAll(): Promise<Order[]> {
    return await this.orderRepository.find({
      relations: ['product'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: ['product'],
    });

    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }

    return order;
  }

  async update(id: string, updateOrderDto: UpdateOrderDto): Promise<Order> {
    const order = await this.findOne(id);
    Object.assign(order, updateOrderDto);
    return await this.orderRepository.save(order);
  }

  async remove(id: string): Promise<void> {
    const order = await this.findOne(id);
    await this.orderRepository.remove(order);
  }
}
