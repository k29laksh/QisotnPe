import {
  IsString,
  IsUUID,
  IsDateString,
  IsOptional,
  IsEnum,
  IsNumber,
  IsPositive,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PaymentMethod } from '../../common/enums';
import { PaginationDto } from '../../common/pagination.dto';

export class CreatePaymentDto {
  @ApiProperty({
    format: 'uuid',
    example: '123e4567-e89b-12d3-a456-426614174000',
    description: 'Purchase Order ID to record payment against',
  })
  @IsUUID()
  purchaseOrderId: string;

  @ApiPropertyOptional({
    example: '2024-01-15',
    description: 'Payment date, defaults to today if not provided',
  })
  @IsOptional()
  @IsDateString()
  paymentDate?: string;

  @ApiProperty({
    example: 5000.5,
    description: 'Payment amount (must be positive and <= outstanding)',
  })
  @IsNumber()
  @IsPositive()
  amount: number;

  @ApiProperty({
    enum: PaymentMethod,
    example: PaymentMethod.NEFT,
  })
  @IsEnum(PaymentMethod)
  paymentMethod: PaymentMethod;

  @ApiPropertyOptional({
    example: 'Invoice #INV-2024-001 payment',
  })
  @IsOptional()
  @IsString()
  notes?: string;
}

export class PaymentFilterDto extends PaginationDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Filter by purchase order ID' })
  @IsOptional()
  @IsUUID()
  purchaseOrderId?: string;

  @ApiPropertyOptional({ enum: PaymentMethod, description: 'Filter by payment method' })
  @IsOptional()
  @IsEnum(PaymentMethod)
  paymentMethod?: PaymentMethod;

  @ApiPropertyOptional({ description: 'Filter payments from this date' })
  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @ApiPropertyOptional({ description: 'Filter payments until this date' })
  @IsOptional()
  @IsDateString()
  dateTo?: string;
}

export class PaymentResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  referenceNumber: string;

  @ApiProperty()
  purchaseOrderId: string;

  @ApiProperty()
  paymentDate: Date;

  @ApiProperty()
  amount: number;

  @ApiProperty({ enum: PaymentMethod })
  paymentMethod: PaymentMethod;

  @ApiPropertyOptional()
  notes: string;

  @ApiProperty()
  isVoided: boolean;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class PaymentWithPoDetailsDto extends PaymentResponseDto {
  @ApiProperty({ description: 'Purchase order details' })
  purchaseOrder: {
    poNumber: string;
    vendorId: string;
    totalAmount: number;
  };
}
