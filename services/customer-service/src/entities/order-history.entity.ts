import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  ManyToOne,
  JoinColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { Customer } from './customer.entity';

export enum OrderStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  SHIPPED = 'shipped',
  DELIVERED = 'delivered',
  CANCELLED = 'cancelled',
}

@Entity('order_history')
export class OrderHistory {
  @ApiProperty({ example: '880e8400-e29b-41d4-a716-446655440000' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: '660e8400-e29b-41d4-a716-446655440000' })
  @Column({ type: 'uuid', unique: true })
  orderId: string; // Reference to order in product-order-service (unique for idempotency)

  @ApiProperty({ type: () => Customer, required: false })
  @ManyToOne(() => Customer, (customer) => customer.orderHistory)
  @JoinColumn({ name: 'customerId' })
  customer: Customer;

  @ApiProperty({ example: '770e8400-e29b-41d4-a716-446655440000' })
  @Column({ type: 'uuid' })
  customerId: string;

  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Column({ type: 'uuid' })
  productId: string;

  @ApiProperty({ example: 'Laptop' })
  @Column({ type: 'varchar', length: 255, nullable: true })
  productName: string | null;

  @ApiProperty({ example: 2 })
  @Column({ type: 'int' })
  quantity: number;

  @ApiProperty({ example: '1999.98' })
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  totalPrice: string;

  @ApiProperty({ enum: OrderStatus, example: OrderStatus.PENDING })
  @Column({
    type: 'enum',
    enum: OrderStatus,
    default: OrderStatus.PENDING,
  })
  status: OrderStatus;

  @ApiProperty()
  @CreateDateColumn()
  createdAt: Date;
}
