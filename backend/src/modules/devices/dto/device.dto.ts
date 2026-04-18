import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

export class CreateDeviceDto {
  @ApiProperty()
  @IsString() @IsNotEmpty()
  name: string;

  @ApiProperty()
  @IsString() @IsNotEmpty()
  ipAddress: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  extension?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  model?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  status?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsNumber()
  locationId?: number;
}

export class UpdateDeviceDto extends PartialType(CreateDeviceDto) {}
