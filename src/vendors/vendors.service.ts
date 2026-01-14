import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Vendor } from './entities/vendor.entity';
import {
  CreateVendorDto,
  UpdateVendorDto,
  VendorWithSummaryDto,
} from './dto/vendor.dto';
import { PaginationDto, PaginatedResult } from '../common/pagination.dto';

@Injectable()
export class VendorsService {
  constructor(
    @InjectRepository(Vendor)
    private readonly vendorRepository: Repository<Vendor>,
  ) {}

  async create(createVendorDto: CreateVendorDto): Promise<Vendor> {
    // Check for duplicate name
    const existingByName = await this.vendorRepository.findOne({
      where: { name: createVendorDto.name },
    });
    if (existingByName) {
      throw new ConflictException(
        `Vendor with name "${createVendorDto.name}" already exists`,
      );
    }

    // Check for duplicate email
    const existingByEmail = await this.vendorRepository.findOne({
      where: { email: createVendorDto.email },
    });
    if (existingByEmail) {
      throw new ConflictException(
        `Vendor with email "${createVendorDto.email}" already exists`,
      );
    }

    const vendor = this.vendorRepository.create(createVendorDto);
    return this.vendorRepository.save(vendor);
  }

  async findAll(
    paginationDto: PaginationDto,
  ): Promise<PaginatedResult<Vendor>> {
    const { page = 1, limit = 20 } = paginationDto;
    const skip = (page - 1) * limit;

    const [data, total] = await this.vendorRepository.findAndCount({
      skip,
      take: limit,
      order: { createdAt: 'DESC' },
    });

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

  async findOne(id: string): Promise<Vendor> {
    const vendor = await this.vendorRepository.findOne({ where: { id } });
    if (!vendor) {
      throw new NotFoundException(`Vendor with ID "${id}" not found`);
    }
    return vendor;
  }

  async findOneWithSummary(id: string): Promise<VendorWithSummaryDto> {
    const result = await this.vendorRepository
      .createQueryBuilder('vendor')
      .leftJoin('vendor.purchaseOrders', 'po')
      .leftJoin('po.payments', 'payment', 'payment.isVoided = false')
      .where('vendor.id = :id', { id })
      .select([
        'vendor.id as id',
        'vendor.name as name',
        'vendor.contactPerson as "contactPerson"',
        'vendor.email as email',
        'vendor.phone as phone',
        'vendor.paymentTerms as "paymentTerms"',
        'vendor.status as status',
        'vendor.createdAt as "createdAt"',
        'vendor.updatedAt as "updatedAt"',
        'COALESCE(SUM(DISTINCT po.totalAmount), 0) as "totalPoAmount"',
        'COALESCE(SUM(payment.amount), 0) as "totalPaid"',
        'COUNT(DISTINCT po.id) as "totalPurchaseOrders"',
      ])
      .groupBy('vendor.id')
      .getRawOne();

    if (!result) {
      throw new NotFoundException(`Vendor with ID "${id}" not found`);
    }

    return {
      ...result,
      paymentTerms: Number(result.paymentTerms),
      totalPoAmount: Number(result.totalPoAmount) || 0,
      totalPaid: Number(result.totalPaid) || 0,
      outstandingBalance:
        Number(result.totalPoAmount) - Number(result.totalPaid) || 0,
      totalPurchaseOrders: Number(result.totalPurchaseOrders) || 0,
    };
  }

  async update(id: string, updateVendorDto: UpdateVendorDto): Promise<Vendor> {
    const vendor = await this.findOne(id);

    // Check for duplicate name if name is being updated
    if (updateVendorDto.name && updateVendorDto.name !== vendor.name) {
      const existingByName = await this.vendorRepository.findOne({
        where: { name: updateVendorDto.name },
      });
      if (existingByName) {
        throw new ConflictException(
          `Vendor with name "${updateVendorDto.name}" already exists`,
        );
      }
    }

    // Check for duplicate email if email is being updated
    if (updateVendorDto.email && updateVendorDto.email !== vendor.email) {
      const existingByEmail = await this.vendorRepository.findOne({
        where: { email: updateVendorDto.email },
      });
      if (existingByEmail) {
        throw new ConflictException(
          `Vendor with email "${updateVendorDto.email}" already exists`,
        );
      }
    }

    Object.assign(vendor, updateVendorDto);
    return this.vendorRepository.save(vendor);
  }

  async remove(id: string): Promise<void> {
    const vendor = await this.findOne(id);
    await this.vendorRepository.softRemove(vendor);
  }
}
