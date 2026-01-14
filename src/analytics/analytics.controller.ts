import { Controller, Get, UseGuards } from '@nestjs/common';
import {
  ApiTags,
  ApiOperation,
  ApiResponse,
  ApiBearerAuth,
} from '@nestjs/swagger';
import { AnalyticsService } from './analytics.service';
import {
  VendorOutstandingDto,
  PaymentAgingReportDto,
  PaymentTrendsReportDto,
} from './dto/analytics.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@ApiTags('analytics')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('analytics')
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('vendor-outstanding')
  @ApiOperation({ summary: 'Get outstanding balance by vendor' })
  @ApiResponse({
    status: 200,
    description: 'Outstanding balance grouped by vendor',
    type: [VendorOutstandingDto],
  })
  getVendorOutstanding(): Promise<VendorOutstandingDto[]> {
    return this.analyticsService.getVendorOutstanding();
  }

  @Get('payment-aging')
  @ApiOperation({
    summary: 'Get payment aging report (0-30, 31-60, 61-90, 90+ days overdue)',
  })
  @ApiResponse({
    status: 200,
    description: 'Payment aging report with buckets',
    type: PaymentAgingReportDto,
  })
  getPaymentAging(): Promise<PaymentAgingReportDto> {
    return this.analyticsService.getPaymentAging();
  }

  @Get('payment-trends')
  @ApiOperation({ summary: 'Get monthly payment trends for the last 6 months' })
  @ApiResponse({
    status: 200,
    description: 'Monthly payment trends',
    type: PaymentTrendsReportDto,
  })
  getPaymentTrends(): Promise<PaymentTrendsReportDto> {
    return this.analyticsService.getPaymentTrends();
  }
}
