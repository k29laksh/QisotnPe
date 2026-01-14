import {
  Controller,
  Get,
  Post,
  Body,
  Put,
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
import { VendorsService } from './vendors.service';
import {
  CreateVendorDto,
  UpdateVendorDto,
  VendorResponseDto,
  VendorWithSummaryDto,
} from './dto/vendor.dto';
import { PaginationDto, PaginatedResult } from '../common/pagination.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { Vendor } from './entities/vendor.entity';

@ApiTags('vendors')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('vendors')
export class VendorsController {
  constructor(private readonly vendorsService: VendorsService) {}

  @Post()
  @ApiOperation({ summary: 'Create a new vendor' })
  @ApiResponse({
    status: 201,
    description: 'Vendor created successfully',
    type: VendorResponseDto,
  })
  @ApiResponse({ status: 400, description: 'Validation error' })
  @ApiResponse({ status: 409, description: 'Vendor name or email already exists' })
  create(@Body() createVendorDto: CreateVendorDto): Promise<Vendor> {
    return this.vendorsService.create(createVendorDto);
  }

  @Get()
  @ApiOperation({ summary: 'List all vendors with pagination' })
  @ApiResponse({
    status: 200,
    description: 'List of vendors',
  })
  findAll(
    @Query() paginationDto: PaginationDto,
  ): Promise<PaginatedResult<Vendor>> {
    return this.vendorsService.findAll(paginationDto);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get vendor details with payment summary' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Vendor details with payment summary',
    type: VendorWithSummaryDto,
  })
  @ApiResponse({ status: 404, description: 'Vendor not found' })
  findOne(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<VendorWithSummaryDto> {
    return this.vendorsService.findOneWithSummary(id);
  }

  @Put(':id')
  @ApiOperation({ summary: 'Update vendor information' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({
    status: 200,
    description: 'Vendor updated successfully',
    type: VendorResponseDto,
  })
  @ApiResponse({ status: 404, description: 'Vendor not found' })
  @ApiResponse({ status: 409, description: 'Vendor name or email already exists' })
  update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() updateVendorDto: UpdateVendorDto,
  ): Promise<Vendor> {
    return this.vendorsService.update(id, updateVendorDto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft delete a vendor' })
  @ApiParam({ name: 'id', type: 'string', format: 'uuid' })
  @ApiResponse({ status: 204, description: 'Vendor deleted successfully' })
  @ApiResponse({ status: 404, description: 'Vendor not found' })
  remove(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    return this.vendorsService.remove(id);
  }
}
