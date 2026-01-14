import {
  IsString,
  IsUUID,
  IsDateString,
  IsOptional,
  IsEnum,
  IsArray,
  ValidateNested,
  IsNumber,
  IsPositive,
  Min,
  ArrayMinSize,
  IsNotEmpty,
} from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PurchaseOrderStatus } from '../../common/enums';
import { PaginationDto } from '../../common/pagination.dto';

export class CreatePurchaseOrderItemDto {
  @ApiProperty({ example: 'Office Supplies - A4 Paper' })
  @IsString()
  @IsNotEmpty()
  description: string;

  @ApiProperty({ example: 10, minimum: 1 })
  @IsNumber()
  @IsPositive()
  @Min(1)
  quantity: number;

  @ApiProperty({ example: 250.5 })
  @IsNumber()
  @IsPositive()
  unitPrice: number;
}

export class CreatePurchaseOrderDto {
  @ApiProperty({ format: 'uuid', example: '123e4567-e89b-12d3-a456-426614174000' })
  @IsUUID()
  vendorId: string;

  @ApiPropertyOptional({
    example: '2024-01-15',
    description: 'PO date, defaults to today if not provided',
  })
  @IsOptional()
  @IsDateString()
  poDate?: string;

  @ApiProperty({ type: [CreatePurchaseOrderItemDto], minItems: 1 })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => CreatePurchaseOrderItemDto)
  items: CreatePurchaseOrderItemDto[];
}

export class UpdatePurchaseOrderStatusDto {
  @ApiProperty({
    enum: PurchaseOrderStatus,
    example: PurchaseOrderStatus.APPROVED,
  })
  @IsEnum(PurchaseOrderStatus)
  status: PurchaseOrderStatus;
}

export class PurchaseOrderFilterDto extends PaginationDto {
  @ApiPropertyOptional({ format: 'uuid', description: 'Filter by vendor ID' })
  @IsOptional()
  @IsUUID()
  vendorId?: string;

  @ApiPropertyOptional({
    enum: PurchaseOrderStatus,
    description: 'Filter by status',
  })
  @IsOptional()
  @IsEnum(PurchaseOrderStatus)
  status?: PurchaseOrderStatus;

  @ApiPropertyOptional({ description: 'Search by PO number' })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({ description: 'Filter POs from this date' })
  @IsOptional()
  @IsDateString()
  dateFrom?: string;

  @ApiPropertyOptional({ description: 'Filter POs until this date' })
  @IsOptional()
  @IsDateString()
  dateTo?: string;
}

export class PurchaseOrderItemResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  description: string;

  @ApiProperty()
  quantity: number;

  @ApiProperty()
  unitPrice: number;

  @ApiProperty()
  lineTotal: number;
}

export class PurchaseOrderResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  poNumber: string;

  @ApiProperty()
  vendorId: string;

  @ApiProperty()
  poDate: Date;

  @ApiProperty()
  totalAmount: number;

  @ApiProperty()
  dueDate: Date;

  @ApiProperty({ enum: PurchaseOrderStatus })
  status: PurchaseOrderStatus;

  @ApiProperty({ type: [PurchaseOrderItemResponseDto] })
  items: PurchaseOrderItemResponseDto[];

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class PurchaseOrderWithPaymentsDto extends PurchaseOrderResponseDto {
  @ApiProperty({ description: 'Total amount paid' })
  totalPaid: number;

  @ApiProperty({ description: 'Outstanding balance' })
  outstandingBalance: number;

  @ApiProperty({ description: 'Payment history' })
  payments: any[];

  @ApiProperty({ description: 'Vendor details' })
  vendor: any;
}
