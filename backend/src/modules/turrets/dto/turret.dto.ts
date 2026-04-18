import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsNumber, IsEnum } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { CallState } from '../../../entities/turret.entity';

export class CreateTurretDto {
  @ApiProperty()
  @IsString() @IsNotEmpty()
  name: string;

  @ApiProperty()
  @IsString() @IsNotEmpty()
  ipAddress: string;

  @ApiPropertyOptional()
  @IsOptional() @IsNumber()
  port?: number;

  @ApiPropertyOptional()
  @IsOptional() @Type(() => Number)
  latitude?: number;

  @ApiPropertyOptional()
  @IsOptional() @Type(() => Number)
  longitude?: number;

  @ApiPropertyOptional()
  @IsOptional() @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({ enum: CallState })
  @IsOptional() @IsEnum(CallState)
  callState?: CallState;

  @ApiPropertyOptional()
  @IsOptional() @IsNumber()
  totalLines?: number;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  description?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsNumber()
  locationId?: number;
}

export class UpdateTurretDto extends PartialType(CreateTurretDto) {}

export class CoordinateFilterDto {
  @ApiProperty()
  @Type(() => Number)
  lat: number;

  @ApiProperty()
  @Type(() => Number)
  lon: number;

  @ApiPropertyOptional({ default: 10 })
  @IsOptional()
  @Type(() => Number)
  radiusKm?: number = 10;
}
