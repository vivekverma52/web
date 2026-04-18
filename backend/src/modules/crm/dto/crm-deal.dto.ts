import { IsString, IsOptional, IsNumber } from 'class-validator';
import { ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { ApiProperty } from '@nestjs/swagger';

export class CreateCrmDealDto {
  @ApiProperty()
  @IsString()
  dealTitle: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  dealRef?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsNumber()
  amount?: number;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  currency?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  stage?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  contactName?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  contactPhone?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsNumber()
  turretId?: number;
}

export class UpdateCrmDealDto extends PartialType(CreateCrmDealDto) {}
