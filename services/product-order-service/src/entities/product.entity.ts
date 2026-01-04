import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
} from 'typeorm';
import { ApiProperty } from '@nestjs/swagger';

@Entity('products')
export class Product {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @PrimaryGeneratedColumn('uuid')
  id: string;

  @ApiProperty({ example: 'Laptop' })
  @Column({ type: 'varchar', length: 255 })
  name: string;

  @ApiProperty({ example: 'High-performance laptop', required: false })
  @Column({ type: 'text', nullable: true })
  description: string;

  @ApiProperty({ example: 999.99 })
  @Column({ type: 'decimal', precision: 10, scale: 2 })
  price: number;

  @ApiProperty({ example: 50 })
  @Column({ type: 'int', default: 0 })
  stock: number;

  @ApiProperty({ example: 'Electronics', required: false })
  @Column({ type: 'varchar', length: 100, nullable: true })
  category: string;

  @ApiProperty()
  @CreateDateColumn()
  createdAt: Date;

  @ApiProperty()
  @UpdateDateColumn()
  updatedAt: Date;
}
