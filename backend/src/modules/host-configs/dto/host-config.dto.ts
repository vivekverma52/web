import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsNumber } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

export class CreateHostConfigDto {
  @ApiProperty()
  @IsString() @IsNotEmpty()
  hostName: string;

  @ApiProperty()
  @IsString() @IsNotEmpty()
  ipAddress: string;

  @ApiPropertyOptional()
  @IsOptional() @IsNumber()
  port?: number;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  configType?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  description?: string;
}

export class UpdateHostConfigDto extends PartialType(CreateHostConfigDto) {}
