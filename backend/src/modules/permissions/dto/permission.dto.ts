import { IsString, IsNotEmpty, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';

export class CreatePermissionDto {
  @ApiProperty({ example: '/dashboard' })
  @IsString() @IsNotEmpty()
  permissionName: string;

  @ApiPropertyOptional()
  @IsOptional() @IsString()
  description?: string;
}

export class UpdatePermissionDto extends PartialType(CreatePermissionDto) {}
