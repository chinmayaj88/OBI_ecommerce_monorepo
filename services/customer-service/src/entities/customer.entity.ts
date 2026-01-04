import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  OneToMany,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';
import { OrderHistory } from './order-history.entity';

@Entity('customers')
export class Customer {
  @ApiProperty({ example: '770e8400-e29b-41d4-a716-446655440000' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'John' })
  @Column({ type: 'varchar', length: 255 })
  firstName: string;

  @ApiProperty({ example: 'Doe' })
  @Column({ type: 'varchar', length: 255 })
  lastName: string;

  @ApiProperty({ example: 'john.doe@example.com' })
  @Column({ type: 'varchar', length: 255, unique: true })
  email: string;

  @ApiProperty({ example: '+1234567890', required: false })
  @Column({ type: 'varchar', length: 20, nullable: true })
  phone: string;

  @ApiProperty({ example: '123 Main St', required: false })
  @Column({ type: 'text', nullable: true })
  address: string;

  @ApiProperty({ type: () => [OrderHistory], required: false })
  @OneToMany(() => OrderHistory, (orderHistory) => orderHistory.customer)
  orderHistory: OrderHistory[];

  @ApiProperty()
  @CreateDateColumn()
  createdAt: Date;

  @ApiProperty()
  @UpdateDateColumn()
  updatedAt: Date;
}
