import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vendor } from '../vendors/entities/vendor.entity';
import { PurchaseOrder } from '../purchase-orders/entities/purchase-order.entity';
import { Payment } from '../payments/entities/payment.entity';
import {
  VendorOutstandingDto,
  PaymentAgingReportDto,
  PaymentTrendsReportDto,
  AgingBucketDto,
  MonthlyTrendDto,
} from './dto/analytics.dto';

@Injectable()
export class AnalyticsService {
  constructor(
    @InjectRepository(Vendor)
    private readonly vendorRepository: Repository<Vendor>,
    @InjectRepository(PurchaseOrder)
    private readonly poRepository: Repository<PurchaseOrder>,
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
  ) {}

  /**
   * Get outstanding balance by vendor
   */
  async getVendorOutstanding(): Promise<VendorOutstandingDto[]> {
    const results = await this.vendorRepository
      .createQueryBuilder('v')
      .leftJoin('v.purchaseOrders', 'po', 'po.deletedAt IS NULL')
      .leftJoin('po.payments', 'p', 'p.isVoided = false AND p.deletedAt IS NULL')
      .select([
        'v.id as "vendorId"',
        'v.name as "vendorName"',
        'COALESCE(SUM(DISTINCT po.totalAmount), 0) as "totalPoAmount"',
        'COALESCE(SUM(p.amount), 0) as "totalPaid"',
        'COUNT(DISTINCT po.id) as "totalPurchaseOrders"',
      ])
      .where('v.deletedAt IS NULL')
      .groupBy('v.id, v.name')
      .orderBy('"vendorName"', 'ASC')
      .getRawMany();

    return results.map((r) => ({
      vendorId: r.vendorId,
      vendorName: r.vendorName,
      totalPoAmount: Number(r.totalPoAmount) || 0,
      totalPaid: Number(r.totalPaid) || 0,
      outstandingBalance: (Number(r.totalPoAmount) || 0) - (Number(r.totalPaid) || 0),
      totalPurchaseOrders: Number(r.totalPurchaseOrders) || 0,
    }));
  }

  /**
   * Get payment aging report (0-30, 31-60, 61-90, 90+ days overdue)
   */
  async getPaymentAging(): Promise<PaymentAgingReportDto> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Get all POs with their outstanding amounts
    const overduePos = await this.poRepository
      .createQueryBuilder('po')
      .leftJoin('po.payments', 'p', 'p.isVoided = false AND p.deletedAt IS NULL')
      .select([
        'po.id as "poId"',
        'po.dueDate as "dueDate"',
        'po.totalAmount as "totalAmount"',
        'COALESCE(SUM(p.amount), 0) as "totalPaid"',
      ])
      .where('po.deletedAt IS NULL')
      .andWhere('po.dueDate < :today', { today })
      .andWhere('po.status != :fullyPaid', { fullyPaid: 'FULLY_PAID' })
      .groupBy('po.id, po.dueDate, po.totalAmount')
      .getRawMany();

    // Calculate aging buckets
    const buckets: Record<string, { amount: number; count: number }> = {
      '0-30': { amount: 0, count: 0 },
      '31-60': { amount: 0, count: 0 },
      '61-90': { amount: 0, count: 0 },
      '90+': { amount: 0, count: 0 },
    };

    let totalOverdue = 0;

    for (const po of overduePos) {
      const dueDate = new Date(po.dueDate);
      const daysOverdue = Math.floor(
        (today.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24),
      );
      const outstanding = Number(po.totalAmount) - Number(po.totalPaid);

      if (outstanding <= 0) continue;

      totalOverdue += outstanding;

      let bucket: string;
      if (daysOverdue <= 30) {
        bucket = '0-30';
      } else if (daysOverdue <= 60) {
        bucket = '31-60';
      } else if (daysOverdue <= 90) {
        bucket = '61-90';
      } else {
        bucket = '90+';
      }

      buckets[bucket].amount += outstanding;
      buckets[bucket].count += 1;
    }

    const agingBuckets: AgingBucketDto[] = Object.entries(buckets).map(
      ([ageBucket, data]) => ({
        ageBucket,
        amount: Math.round(data.amount * 100) / 100,
        count: data.count,
      }),
    );

    return {
      buckets: agingBuckets,
      totalOverdue: Math.round(totalOverdue * 100) / 100,
    };
  }

  /**
   * Get payment trends for the last 6 months
   */
  async getPaymentTrends(): Promise<PaymentTrendsReportDto> {
    const sixMonthsAgo = new Date();
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 6);
    sixMonthsAgo.setDate(1);
    sixMonthsAgo.setHours(0, 0, 0, 0);

    const results = await this.paymentRepository
      .createQueryBuilder('p')
      .select([
        "TO_CHAR(p.paymentDate, 'YYYY-MM') as month",
        'SUM(p.amount) as "totalPayments"',
        'COUNT(p.id) as "paymentCount"',
      ])
      .where('p.isVoided = false')
      .andWhere('p.deletedAt IS NULL')
      .andWhere('p.paymentDate >= :sixMonthsAgo', { sixMonthsAgo })
      .groupBy('month')
      .orderBy('month', 'ASC')
      .getRawMany();

    const trends: MonthlyTrendDto[] = results.map((r) => ({
      month: r.month,
      totalPayments: Number(r.totalPayments) || 0,
      paymentCount: Number(r.paymentCount) || 0,
    }));

    const totalPaymentsLastSixMonths = trends.reduce(
      (sum, t) => sum + t.totalPayments,
      0,
    );

    return {
      trends,
      totalPaymentsLastSixMonths: Math.round(totalPaymentsLastSixMonths * 100) / 100,
    };
  }
}
