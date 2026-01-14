import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  ParseUUIDPipe,
  HttpCode,
  HttpStatus,
} from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
  ApiParam,
} from '@nestjs/swagger';
import { PurchaseOrdersService } from './purchase-orders.service';
import {
  CreatePurchaseOrderDto,
  UpdatePurchaseOrderStatusDto,
  PurchaseOrderFilterDto,
  PurchaseOrderResponseDto,
  PurchaseOrderWithPaymentsDto,
} from './dto/purchase-order.dto';
import { PaginatedResult } from '../common/pagination.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PurchaseOrder } from './entities/purchase-order.entity';

@ApiTags('purchase-orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('purchase-orders')
export class PurchaseOrdersController {
  constructor(
    private readonly purchaseOrdersService: PurchaseOrdersService,
  ) {}

  @Post()
  @ApiOperation({ summary: 'Create a new purchase order' })
  @ApiResponse({
    status: 201,
    description: 'Purchase order created successfully',
    type: PurchaseOrderResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Validation error or inactive vendor' })
  @ApiResponse({ status: 404, description: 'Vendor not found' })
  create(
    @Body() createPurchaseOrderDto: CreatePurchaseOrderDto,
  ): Promise<PurchaseOrder> {
    return this.purchaseOrdersService.create(createPurchaseOrderDto);
  }

  @Get()
  @ApiOperation({ summary: 'List all purchase orders with filtering and pagination' })
  @ApiResponse({
    status: 200,
    description: 'List of purchase orders',
  })
  findAll(
    @Query() filterDto: PurchaseOrderFilterDto,
  ): Promise<PaginatedResult<PurchaseOrder>> {
    return this.purchaseOrdersService.findAll(filterDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get purchase order details with payment history' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Purchase order details with payments',
    type: PurchaseOrderWithPaymentsDto,
  })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<PurchaseOrderWithPaymentsDto> {
    return this.purchaseOrdersService.findOne(id);
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Update purchase order status' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Purchase order status updated',
    type: PurchaseOrderResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Invalid status transition' })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateStatusDto: UpdatePurchaseOrderStatusDto,
  ): Promise<PurchaseOrder> {
    return this.purchaseOrdersService.updateStatus(id, updateStatusDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft delete a purchase order' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Purchase order deleted successfully' })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.purchaseOrdersService.remove(id);
  }
}
