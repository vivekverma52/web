import {
  Controller, Get, Post, Put, Delete, Body, Param, Query, ParseIntPipe, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { HostConfigsService } from './host-configs.service';
import { CreateHostConfigDto, UpdateHostConfigDto } from './dto/host-config.dto';

@ApiTags('Host IP Configs')
@ApiBearerAuth()
@Controller('host-ip-configs')
export class HostConfigsController {
  constructor(private hostConfigsService: HostConfigsService) {}

  @Get()
  findAll() {
    return this.hostConfigsService.findAll();
  }

  @Get('getAll')
  getAll() {
    return this.hostConfigsService.findAll();
  }

  @Get('ip')
  findByIp(@Query('ip') ip: string) {
    return this.hostConfigsService.findByIp(ip);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.hostConfigsService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateHostConfigDto) {
    return this.hostConfigsService.create(dto);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateHostConfigDto) {
    return this.hostConfigsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.hostConfigsService.remove(id);
  }
}
