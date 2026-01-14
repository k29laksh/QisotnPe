import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource } from 'typeorm';
import { Payment } from './entities/payment.entity';
import { PurchaseOrder } from '../purchase-orders/entities/purchase-order.entity';
import { PurchaseOrdersService } from '../purchase-orders/purchase-orders.service';
import {
  CreatePaymentDto,
  PaymentFilterDto,
  PaymentWithPoDetailsDto,
} from './dto/payment.dto';
import { PaginatedResult } from '../common/pagination.dto';
import { PurchaseOrderStatus } from '../common/enums';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment)
    private readonly paymentRepository: Repository<Payment>,
    @InjectRepository(PurchaseOrder)
    private readonly poRepository: Repository<PurchaseOrder>,
    private readonly purchaseOrdersService: PurchaseOrdersService,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Generate unique payment reference in format: PAY-YYYYMMDD-XXX
   */
  private async generatePaymentReference(): Promise<string> {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = `PAY-${dateStr}-`;

    const latestPayment = await this.paymentRepository
      .createQueryBuilder('payment')
      .where('payment.referenceNumber LIKE :prefix', { prefix: `${prefix}%` })
      .orderBy('payment.referenceNumber', 'DESC')
      .getOne();

    let sequence = 1;
    if (latestPayment) {
      const lastSequence = parseInt(
        latestPayment.referenceNumber.split('-').pop() || '0',
      );
      sequence = lastSequence + 1;
    }

    return `${prefix}${sequence.toString().padStart(3, '0')}`;
  }

  async create(createPaymentDto: CreatePaymentDto): Promise<Payment> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      // Validate PO exists
      const po = await this.poRepository.findOne({
        where: { id: createPaymentDto.purchaseOrderId },
      });

      if (!po) {
        throw new NotFoundException(
          `Purchase order with ID "${createPaymentDto.purchaseOrderId}" not found`,
        );
      }

      // Check if PO is in valid status for payment
      if (po.status === PurchaseOrderStatus.DRAFT) {
        throw new BadRequestException(
          'Cannot record payment for a draft purchase order. Please approve the PO first.',
        );
      }

      if (po.status === PurchaseOrderStatus.FULLY_PAID) {
        throw new BadRequestException(
          'This purchase order is already fully paid.',
        );
      }

      // Calculate outstanding amount
      const outstanding = await this.purchaseOrdersService.getOutstandingAmount(
        createPaymentDto.purchaseOrderId,
      );

      // Validate payment amount
      if (createPaymentDto.amount <= 0) {
        throw new BadRequestException('Payment amount must be positive');
      }

      if (createPaymentDto.amount > outstanding) {
        throw new BadRequestException(
          `Payment amount (${createPaymentDto.amount}) exceeds outstanding balance (${outstanding})`,
        );
      }

      // Generate reference number
      const referenceNumber = await this.generatePaymentReference();

      // Create payment
      const payment = this.paymentRepository.create({
        ...createPaymentDto,
        referenceNumber,
        paymentDate: createPaymentDto.paymentDate
          ? new Date(createPaymentDto.paymentDate)
          : new Date(),
        isVoided: false,
      });

      const savedPayment = await queryRunner.manager.save(payment);

      // Update PO status
      await this.purchaseOrdersService.updatePoStatusAfterPayment(
        createPaymentDto.purchaseOrderId,
        queryRunner.manager,
      );


      await queryRunner.commitTransaction();

      return savedPayment;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }

  async findAll(filterDto: PaymentFilterDto): Promise<PaginatedResult<Payment>> {
    const {
      page = 1,
      limit = 20,
      purchaseOrderId,
      paymentMethod,
      dateFrom,
      dateTo,
    } = filterDto;
    const skip = (page - 1) * limit;

    const queryBuilder = this.paymentRepository
      .createQueryBuilder('payment')
      .leftJoinAndSelect('payment.purchaseOrder', 'po')
      .where('payment.isVoided = false');

    if (purchaseOrderId) {
      queryBuilder.andWhere('payment.purchaseOrderId = :purchaseOrderId', {
        purchaseOrderId,
      });
    }

    if (paymentMethod) {
      queryBuilder.andWhere('payment.paymentMethod = :paymentMethod', {
        paymentMethod,
      });
    }

    if (dateFrom) {
      queryBuilder.andWhere('payment.paymentDate >= :dateFrom', { dateFrom });
    }

    if (dateTo) {
      queryBuilder.andWhere('payment.paymentDate <= :dateTo', { dateTo });
    }

    queryBuilder
      .orderBy('payment.createdAt', 'DESC')
      .skip(skip)
      .take(limit);

    const [data, total] = await queryBuilder.getManyAndCount();

    return {
      data,
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async findOne(id: string): Promise<PaymentWithPoDetailsDto> {
    const payment = await this.paymentRepository
      .createQueryBuilder('payment')
      .leftJoinAndSelect('payment.purchaseOrder', 'po')
      .where('payment.id = :id', { id })
      .getOne();

    if (!payment) {
      throw new NotFoundException(`Payment with ID "${id}" not found`);
    }

    return {
      ...payment,
      amount: Number(payment.amount),
      purchaseOrder: {
        poNumber: payment.purchaseOrder.poNumber,
        vendorId: payment.purchaseOrder.vendorId,
        totalAmount: Number(payment.purchaseOrder.totalAmount),
      },
    };
  }

  async voidPayment(id: string): Promise<Payment> {
    const queryRunner = this.dataSource.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const payment = await this.paymentRepository.findOne({
        where: { id },
        relations: ['purchaseOrder'],
      });

      if (!payment) {
        throw new NotFoundException(`Payment with ID "${id}" not found`);
      }

      if (payment.isVoided) {
        throw new BadRequestException('Payment is already voided');
      }

      // Void the payment
      payment.isVoided = true;
      const voidedPayment = await queryRunner.manager.save(payment);

      // Recalculate PO status
      await this.purchaseOrdersService.updatePoStatusAfterPayment(
        payment.purchaseOrderId,
        queryRunner.manager,
      );


      await queryRunner.commitTransaction();

      return voidedPayment;
    } catch (error) {
      await queryRunner.rollbackTransaction();
      throw error;
    } finally {
      await queryRunner.release();
    }
  }
}
