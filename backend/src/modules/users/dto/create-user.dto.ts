import { IsString, IsNotEmpty, IsOptional, IsBoolean, IsNumber, IsArray } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty()
  @IsString() @IsNotEmpty()
  username: string;

  @ApiProperty()
  @IsString() @IsNotEmpty()
  password: string;

  @ApiProperty()
  @IsString() @IsNotEmpty()
  name: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  phoneNo?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  gender?: string;

  @ApiPropertyOptional()
  @IsOptional() @IsNumber()
  locationId?: number;

  @ApiPropertyOptional()
  @IsOptional() @IsBoolean()
  active?: boolean;

  @ApiPropertyOptional({ type: [Number] })
  @IsOptional() @IsArray()
  roleIds?: number[];
}
