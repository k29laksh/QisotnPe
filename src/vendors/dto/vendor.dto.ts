import {
  IsString,
  IsEmail,
  IsOptional,
  IsEnum,
  IsNotEmpty,
  IsPhoneNumber,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { VendorStatus, PaymentTerms } from '../../common/enums';

export class CreateVendorDto {
  @ApiProperty({ example: 'Acme Supplies Ltd' })
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiPropertyOptional({ example: 'John Doe' })
  @IsOptional()
  @IsString()
  contactPerson?: string;

  @ApiProperty({ example: 'contact@acmesupplies.com' })
  @IsEmail()
  @IsNotEmpty()
  email: string;

  @ApiPropertyOptional({ example: '+919876543210' })
  @IsOptional()
  @IsString()
  phone?: string;

  @ApiPropertyOptional({
    enum: PaymentTerms,
    example: PaymentTerms.DAYS_30,
    description: 'Payment terms in days (7, 15, 30, 45, or 60)',
  })
  @IsOptional()
  @IsEnum(PaymentTerms)
  paymentTerms?: PaymentTerms;

  @ApiPropertyOptional({
    enum: VendorStatus,
    example: VendorStatus.ACTIVE,
  })
  @IsOptional()
  @IsEnum(VendorStatus)
  status?: VendorStatus;
}

export class UpdateVendorDto extends PartialType(CreateVendorDto) {}

export class VendorResponseDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  name: string;

  @ApiPropertyOptional()
  contactPerson: string;

  @ApiProperty()
  email: string;

  @ApiPropertyOptional()
  phone: string;

  @ApiProperty({ enum: PaymentTerms })
  paymentTerms: PaymentTerms;

  @ApiProperty({ enum: VendorStatus })
  status: VendorStatus;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}

export class VendorWithSummaryDto extends VendorResponseDto {
  @ApiProperty({ description: 'Total amount of all purchase orders' })
  totalPoAmount: number;

  @ApiProperty({ description: 'Total amount paid across all POs' })
  totalPaid: number;

  @ApiProperty({ description: 'Outstanding balance (totalPoAmount - totalPaid)' })
  outstandingBalance: number;

  @ApiProperty({ description: 'Number of purchase orders' })
  totalPurchaseOrders: number;
}
