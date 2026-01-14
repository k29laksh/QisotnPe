import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class VendorOutstandingDto {
  @ApiProperty()
  vendorId: string;

  @ApiProperty()
  vendorName: string;

  @ApiProperty()
  totalPoAmount: number;

  @ApiProperty()
  totalPaid: number;

  @ApiProperty()
  outstandingBalance: number;

  @ApiProperty()
  totalPurchaseOrders: number;
}

export class AgingBucketDto {
  @ApiProperty({ example: '0-30' })
  ageBucket: string;

  @ApiProperty()
  amount: number;

  @ApiProperty()
  count: number;
}

export class PaymentAgingReportDto {
  @ApiProperty({ type: [AgingBucketDto] })
  buckets: AgingBucketDto[];

  @ApiProperty()
  totalOverdue: number;
}

export class MonthlyTrendDto {
  @ApiProperty({ example: '2024-01' })
  month: string;

  @ApiProperty()
  totalPayments: number;

  @ApiProperty()
  paymentCount: number;
}

export class PaymentTrendsReportDto {
  @ApiProperty({ type: [MonthlyTrendDto] })
  trends: MonthlyTrendDto[];

  @ApiProperty()
  totalPaymentsLastSixMonths: number;
}
