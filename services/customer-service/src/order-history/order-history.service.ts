import { Injectable, NotFoundException, Logger } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { OrderHistory, OrderStatus } from '../entities/order-history.entity';
import { CustomersService } from '../customers/customers.service';

interface OrderCreatedEvent {
  orderId: string;
  customerId: string;
  productId: string;
  productName: string;
  quantity: number;
  totalPrice: string;
  status: string;
  createdAt: string;
}

@Injectable()
export class OrderHistoryService {
  private readonly logger = new Logger(OrderHistoryService.name);

  constructor(
    @InjectRepository(OrderHistory)
    private readonly orderHistoryRepository: Repository<OrderHistory>,
    private readonly customersService: CustomersService,
  ) {}

  async createFromEvent(event: OrderCreatedEvent): Promise<OrderHistory> {
    // EVENT-DRIVEN ARCHITECTURE: Handle eventual consistency
    // Customer might not exist yet if order was placed before UserRegistered event was processed
    // In this case, create a minimal customer record to ensure data consistency
    try {
      await this.customersService.findOne(event.customerId);
    } catch (error) {
      // Customer doesn't exist - create minimal customer record for eventual consistency
      // This handles the case where order was placed before customer profile was created
      this.logger.warn(
        `Customer ${event.customerId} not found when processing order. ` +
        `Creating minimal customer record for eventual consistency.`,
      );
      
      try {
        // Create minimal customer record (will be updated when UserRegistered event is processed)
        await this.customersService.create({
          id: event.customerId,
          firstName: 'Unknown',
          lastName: 'Customer',
          email: `${event.customerId}@placeholder.com`, // Placeholder email
        });
        this.logger.log(`Created minimal customer record for ${event.customerId}`);
      } catch (createError) {
        // If creation fails (e.g., customer was just created by another process), that's fine
        // Try to fetch again
        this.logger.log(`Customer ${event.customerId} may have been created concurrently, retrying...`);
        try {
          await this.customersService.findOne(event.customerId);
        } catch (retryError) {
          // If still doesn't exist, log error but continue (eventual consistency)
          this.logger.error(
            `Failed to create/find customer ${event.customerId}. ` +
            `Order history will be created but customer record is missing.`,
          );
        }
      }
    }

    // Check if order history already exists (idempotency check)
    const existingOrder = await this.orderHistoryRepository.findOne({
      where: { orderId: event.orderId },
    });

    if (existingOrder) {
      this.logger.log(
        `Order history already exists for order ${event.orderId} - idempotent operation`,
      );
      return existingOrder;
    }

    try {
      // Create order history with idempotency protection
      const orderHistory = this.orderHistoryRepository.create({
        orderId: event.orderId,
        customerId: event.customerId,
        productId: event.productId,
        productName: event.productName || 'Unknown Product',
        quantity: event.quantity,
        totalPrice: event.totalPrice,
        status: event.status as OrderStatus,
        createdAt: new Date(event.createdAt),
      });

      const saved = await this.orderHistoryRepository.save(orderHistory);
      this.logger.log(`Order history created for order ${event.orderId}`);

      return saved;
    } catch (error: unknown) {
      // Handle unique constraint violation (race condition protection)
      if (
        error &&
        typeof error === 'object' &&
        'code' in error &&
        error.code === '23505' // PostgreSQL unique violation
      ) {
        this.logger.warn(
          `Race condition detected for order ${event.orderId}, fetching existing record`,
        );
        const existing = await this.orderHistoryRepository.findOne({
          where: { orderId: event.orderId },
        });
        if (existing) {
          return existing;
        }
      }

      // Re-throw if it's not a unique constraint violation
      this.logger.error(
        `Failed to create order history for order ${event.orderId}:`,
        error,
      );
      throw error;
    }
  }

  async findAll(): Promise<OrderHistory[]> {
    return await this.orderHistoryRepository.find({
      relations: ['customer'],
      order: { createdAt: 'DESC' },
    });
  }

  async findByCustomerId(customerId: string): Promise<OrderHistory[]> {
    return await this.orderHistoryRepository.find({
      where: { customerId },
      relations: ['customer'],
      order: { createdAt: 'DESC' },
    });
  }

  async findOne(id: string): Promise<OrderHistory> {
    const orderHistory = await this.orderHistoryRepository.findOne({
      where: { id },
      relations: ['customer'],
    });

    if (!orderHistory) {
      throw new NotFoundException(`Order history with ID ${id} not found`);
    }

    return orderHistory;
  }

  async updateStatus(
    orderId: string,
    status: OrderStatus,
  ): Promise<OrderHistory> {
    const orderHistory = await this.orderHistoryRepository.findOne({
      where: { orderId },
    });

    if (!orderHistory) {
      throw new NotFoundException(
        `Order history with order ID ${orderId} not found`,
      );
    }

    orderHistory.status = status;
    return await this.orderHistoryRepository.save(orderHistory);
  }
}
