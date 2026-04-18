import {
  Controller, Get, Post, Put, Delete, Body, Param, ParseIntPipe, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { CrmService } from './crm.service';
import { CreateCrmDealDto, UpdateCrmDealDto } from './dto/crm-deal.dto';

@ApiTags('CRM Deals')
@ApiBearerAuth()
@Controller('crm-deals')
export class CrmController {
  constructor(private crmService: CrmService) {}

  @Get()
  findAll() {
    return this.crmService.findAll();
  }

  @Post()
  create(@Body() dto: CreateCrmDealDto) {
    return this.crmService.create(dto);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateCrmDealDto) {
    return this.crmService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.crmService.remove(id);
  }
}
