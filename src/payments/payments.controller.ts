import {
  Controller,
  Get,
  Post,
  Body,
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
import { PaymentsService } from './payments.service';
import {
  CreatePaymentDto,
  PaymentFilterDto,
  PaymentResponseDto,
  PaymentWithPoDetailsDto,
} from './dto/payment.dto';
import { PaginatedResult } from '../common/pagination.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Payment } from './entities/payment.entity';

@ApiTags('payments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post()
  @ApiOperation({ summary: 'Record a payment against a purchase order' })
  @ApiResponse({
    status: 201,
    description: 'Payment recorded successfully',
    type: PaymentResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Validation error or payment exceeds outstanding' })
  @ApiResponse({ status: 404, description: 'Purchase order not found' })
  create(@Body() createPaymentDto: CreatePaymentDto): Promise<Payment> {
    return this.paymentsService.create(createPaymentDto);
  }

  @Get()
  @ApiOperation({ summary: 'List all payments with filtering and pagination' })
  @ApiResponse({
    status: 200,
    description: 'List of payments',
  })
  findAll(
    @Query() filterDto: PaymentFilterDto,
  ): Promise<PaginatedResult<Payment>> {
    return this.paymentsService.findAll(filterDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get payment details' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Payment details with PO information',
    type: PaymentWithPoDetailsDto,
  })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<PaymentWithPoDetailsDto> {
    return this.paymentsService.findOne(id);
  }

  @Delete(':id')
  @ApiOperation({ summary: 'Void a payment (soft delete) and recalculate PO status' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Payment voided successfully',
    type: PaymentResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Payment already voided' })
  @ApiResponse({ status: 404, description: 'Payment not found' })
  voidPayment(@Param('id', ParseUUIDPipe) id: string): Promise<Payment> {
    return this.paymentsService.voidPayment(id);
  }
}
