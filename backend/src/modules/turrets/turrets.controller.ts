import {
  Controller, Get, Post, Put, Delete, Body, Param, Query,
  ParseIntPipe, HttpCode, HttpStatus, UseInterceptors, UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth, ApiConsumes, ApiOperation } from '@nestjs/swagger';
import { TurretsService } from './turrets.service';
import { CreateTurretDto, UpdateTurretDto, CoordinateFilterDto } from './dto/turret.dto';

@ApiTags('Turrets')
@ApiBearerAuth()
@Controller('turrets')
export class TurretsController {
  constructor(private turretsService: TurretsService) {}

  @Get()
  findAll() {
    return this.turretsService.findAll();
  }

  @Get('active')
  findActive() {
    return this.turretsService.findActive();
  }

  @Get('active/by-coordinates')
  findByCoordinates(@Query() query: CoordinateFilterDto) {
    return this.turretsService.findActiveByCoordinates(query.lat, query.lon, query.radiusKm);
  }

  @Get('turretName/:name')
  findByName(@Param('name') name: string) {
    return this.turretsService.findByName(name);
  }

  @Get(':id')
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.turretsService.findOne(id);
  }

  @Post()
  create(@Body() dto: CreateTurretDto) {
    return this.turretsService.create(dto);
  }

  @Post('upload')
  @ApiOperation({ summary: 'Bulk upload turrets via CSV' })
  @ApiConsumes('multipart/form-data')
  @UseInterceptors(FileInterceptor('file'))
  uploadCsv(@UploadedFile() file: Express.Multer.File) {
    return this.turretsService.bulkUploadCsv(file.buffer);
  }

  @Put(':id')
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateTurretDto) {
    return this.turretsService.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.turretsService.remove(id);
  }
}
