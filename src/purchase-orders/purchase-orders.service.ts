import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, Like, Between, LessThanOrEqual, MoreThanOrEqual } from 'typeorm';
import { PurchaseOrder } from './entities/purchase-order.entity';
import { PurchaseOrderItem } from './entities/purchase-order-item.entity';
import { Vendor } from '../vendors/entities/vendor.entity';
import {
  CreatePurchaseOrderDto,
  UpdatePurchaseOrderStatusDto,
  PurchaseOrderFilterDto,
  PurchaseOrderWithPaymentsDto,
} from './dto/purchase-order.dto';
import { PaginatedResult } from '../common/pagination.dto';
import { PurchaseOrderStatus, VendorStatus } from '../common/enums';

@Injectable()
export class PurchaseOrdersService {
  constructor(
    @InjectRepository(PurchaseOrder)
    private readonly poRepository: Repository<PurchaseOrder>,
    @InjectRepository(PurchaseOrderItem)
    private readonly poItemRepository: Repository<PurchaseOrderItem>,
    @InjectRepository(Vendor)
    private readonly vendorRepository: Repository<Vendor>,
    private readonly dataSource: DataSource,
  ) {}

  /**
   * Generate unique PO number in format: PO-YYYYMMDD-XXX
   */
  private async generatePoNumber(): Promise<string> {
    const today = new Date();
    const dateStr = today.toISOString().slice(0, 10).replace(/-/g, '');
    const prefix = `PO-${dateStr}-`;

    // Find the latest PO number for today
    const latestPo = await this.poRepository
      .createQueryBuilder('po')
      .where('po.poNumber LIKE :prefix', { prefix: `${prefix}%` })
      .orderBy('po.poNumber', 'DESC')
      .getOne();

    let sequence = 1;
    if (latestPo) {
      const lastSequence = parseInt(latestPo.poNumber.split('-').pop() || '0');
      sequence = lastSequence + 1;
    }

    return `${prefix}${sequence.toString().padStart(3, '0')}`;
  }

  /**
   * Calculate due date based on PO date and vendor payment terms
   */
  private calculateDueDate(poDate: Date, paymentTermsDays: number): Date {
    const dueDate = new Date(poDate);
    dueDate.setDate(dueDate.getDate() + paymentTermsDays);
    return dueDate;
  }

  async create(
    createPurchaseOrderDto: CreatePurchaseOrderDto,
  ): Promise<PurchaseOrder> {
    // Validate vendor exists and is active
    const vendor = await this.vendorRepository.findOne({
      where: { id: createPurchaseOrderDto.vendorId },
    });

    if (!vendor) {
      throw new NotFoundException(
        `Vendor with ID "${createPurchaseOrderDto.vendorId}" not found`,
      );
    }

    if (vendor.status === VendorStatus.INACTIVE) {
      throw new BadRequestException(
        'Cannot create purchase order for inactive vendor',
      );
    }

    // Generate PO number
    const poNumber = await this.generatePoNumber();

    // Calculate line totals and total amount
    const poDate = createPurchaseOrderDto.poDate
      ? new Date(createPurchaseOrderDto.poDate)
      : new Date();

    const items = createPurchaseOrderDto.items.map((item) => {
      const lineTotal = item.quantity * item.unitPrice;
      return {
        ...item,
        lineTotal,
      };
    });

    const totalAmount = items.reduce((sum, item) => sum + item.lineTotal, 0);

    // Calculate due date
    const dueDate = this.calculateDueDate(poDate, vendor.paymentTerms);

    // Create PO with items
    const purchaseOrder = this.poRepository.create({
      poNumber,
      vendorId: createPurchaseOrderDto.vendorId,
      poDate,
      totalAmount,
      dueDate,
      status: PurchaseOrderStatus.DRAFT,
      items: items.map((item) => this.poItemRepository.create(item)),
    });

    return this.poRepository.save(purchaseOrder);
  }

  async findAll(
    filterDto: PurchaseOrderFilterDto,
  ): Promise<PaginatedResult<PurchaseOrder>> {
    const { page = 1, limit = 20, vendorId, status, search, dateFrom, dateTo } = filterDto;
    const skip = (page - 1) * limit;

    const queryBuilder = this.poRepository
      .createQueryBuilder('po')
      .leftJoinAndSelect('po.items', 'items')
      .leftJoinAndSelect('po.vendor', 'vendor');

    if (vendorId) {
      queryBuilder.andWhere('po.vendorId = :vendorId', { vendorId });
    }

    if (status) {
      queryBuilder.andWhere('po.status = :status', { status });
    }

    if (search) {
      queryBuilder.andWhere('po.poNumber ILIKE :search', {
        search: `%${search}%`,
      });
    }

    if (dateFrom) {
      queryBuilder.andWhere('po.poDate >= :dateFrom', { dateFrom });
    }

    if (dateTo) {
      queryBuilder.andWhere('po.poDate <= :dateTo', { dateTo });
    }

    queryBuilder.orderBy('po.createdAt', 'DESC').skip(skip).take(limit);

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

  async findOne(id: string): Promise<PurchaseOrderWithPaymentsDto> {
    const po = await this.poRepository
      .createQueryBuilder('po')
      .leftJoinAndSelect('po.items', 'items')
      .leftJoinAndSelect('po.vendor', 'vendor')
      .leftJoinAndSelect('po.payments', 'payments', 'payments.isVoided = false')
      .where('po.id = :id', { id })
      .getOne();

    if (!po) {
      throw new NotFoundException(`Purchase order with ID "${id}" not found`);
    }

    const totalPaid = po.payments?.reduce(
      (sum, payment) => sum + Number(payment.amount),
      0,
    ) || 0;

    return {
      ...po,
      totalAmount: Number(po.totalAmount),
      totalPaid,
      outstandingBalance: Number(po.totalAmount) - totalPaid,
    };
  }

  async updateStatus(
    id: string,
    updateStatusDto: UpdatePurchaseOrderStatusDto,
  ): Promise<PurchaseOrder> {
    const po = await this.poRepository.findOne({ where: { id } });

    if (!po) {
      throw new NotFoundException(`Purchase order with ID "${id}" not found`);
    }

    // Validate status transitions
    const validTransitions: Record<PurchaseOrderStatus, PurchaseOrderStatus[]> = {
      [PurchaseOrderStatus.DRAFT]: [PurchaseOrderStatus.APPROVED],
      [PurchaseOrderStatus.APPROVED]: [
        PurchaseOrderStatus.PARTIALLY_PAID,
        PurchaseOrderStatus.FULLY_PAID,
      ],
      [PurchaseOrderStatus.PARTIALLY_PAID]: [PurchaseOrderStatus.FULLY_PAID],
      [PurchaseOrderStatus.FULLY_PAID]: [],
    };

    // Allow manual status update only for DRAFT -> APPROVED
    if (
      updateStatusDto.status !== PurchaseOrderStatus.APPROVED ||
      po.status !== PurchaseOrderStatus.DRAFT
    ) {
      if (!validTransitions[po.status].includes(updateStatusDto.status)) {
        throw new BadRequestException(
          `Cannot transition from ${po.status} to ${updateStatusDto.status}`,
        );
      }
    }

    po.status = updateStatusDto.status;
    return this.poRepository.save(po);
  }

  async getOutstandingAmount(poId: string, manager?: any): Promise<number> {
    const repo = manager ? manager.getRepository(PurchaseOrder) : this.poRepository;
    
    const po = await repo
      .createQueryBuilder('po')
      .leftJoin('po.payments', 'payment', 'payment.isVoided = false')
      .where('po.id = :poId', { poId })
      .select([
        'po.totalAmount as "totalAmount"',
        'COALESCE(SUM(payment.amount), 0) as "totalPaid"',
      ])
      .groupBy('po.id')
      .getRawOne();

    if (!po) {
      throw new NotFoundException(`Purchase order with ID "${poId}" not found`);
    }

    return Number(po.totalAmount) - Number(po.totalPaid);
  }

  async updatePoStatusAfterPayment(poId: string, manager?: any): Promise<void> {
    const repo = manager ? manager.getRepository(PurchaseOrder) : this.poRepository;
    const po = await repo.findOne({ where: { id: poId } });
    if (!po) return;

    const outstanding = await this.getOutstandingAmount(poId, manager);

    if (outstanding <= 0) {
      po.status = PurchaseOrderStatus.FULLY_PAID;
    } else if (outstanding < Number(po.totalAmount)) {
      po.status = PurchaseOrderStatus.PARTIALLY_PAID;
    } else if (po.status !== PurchaseOrderStatus.DRAFT) {
      po.status = PurchaseOrderStatus.APPROVED;
    }

    await repo.save(po);
  }


  async remove(id: string): Promise<void> {
    const po = await this.poRepository.findOne({ where: { id } });
    if (!po) {
      throw new NotFoundException(`Purchase order with ID "${id}" not found`);
    }
    await this.poRepository.softRemove(po);
  }
}
