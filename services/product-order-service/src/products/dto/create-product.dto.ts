import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  Min,
  IsPositive,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateProductDto {
  @ApiProperty({ example: 'Laptop', description: 'Product name' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({
    example: 'High-performance laptop',
    description: 'Product description',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiProperty({ example: 999.99, description: 'Product price', minimum: 0.01 })
  @IsNumber()
  @IsPositive()
  @Min(0.01)
  price: number;

  @ApiProperty({ example: 50, description: 'Stock quantity', minimum: 0 })
  @IsNumber()
  @Min(0)
  stock: number;

  @ApiPropertyOptional({
    example: 'Electronics',
    description: 'Product category',
  })
  @IsString()
  @IsOptional()
  category?: string;
}
