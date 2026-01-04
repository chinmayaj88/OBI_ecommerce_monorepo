import { Controller, Get, Param } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiResponse, ApiParam } from '@nestjs/swagger';
import { OrderHistoryService } from './order-history.service';
import { OrderHistory } from '../entities/order-history.entity';

@ApiTags('order-history')
@Controller('order-history')
export class OrderHistoryController {
  constructor(private readonly orderHistoryService: OrderHistoryService) {}

  @Get()
  @ApiOperation({ summary: 'Get all order history' })
  @ApiResponse({
    status: 200,
    description: 'List of all order history',
    type: [OrderHistory],
  })
  findAll() {
    return this.orderHistoryService.findAll();
  }

  @Get('customer/:customerId')
  @ApiOperation({ 
    summary: 'Get order history for a customer',
    description: 'Retrieves all order history entries for a specific customer. Order history is created automatically when Customer Service consumes OrderCreated events from RabbitMQ.'
  })
  @ApiParam({ name: 'customerId', type: 'string', format: 'uuid', description: 'Customer UUID' })
  @ApiResponse({
    status: 200,
    description: 'Customer order history retrieved successfully',
    type: [OrderHistory],
  })
  @ApiResponse({ status: 404, description: 'Customer not found' })
  findByCustomerId(@Param('customerId') customerId: string) {
    return this.orderHistoryService.findByCustomerId(customerId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get order history by ID' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Order history found',
    type: OrderHistory,
  })
  @ApiResponse({ status: 404, description: 'Order history not found' })
  findOne(@Param('id') id: string) {
    return this.orderHistoryService.findOne(id);
  }
}
