import { IsOptional, IsString, IsNumber } from 'class-validator';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { PaginationDto } from '../../../common/dto/pagination.dto';

export class CallAuditFilterDto extends PaginationDto {
  @ApiPropertyOptional()
  @IsOptional() @IsString()
  startDate?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  endDate?: string;

  @ApiPropertyOptional()
  @IsOptional() @Type(() => Number) @IsNumber()
  turretId?: number;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  turretName?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  lineName?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  line?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  partyNumber?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  callState?: string;
}
