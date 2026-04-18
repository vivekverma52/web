import { IsString, IsNotEmpty } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
import { PartialType } from '@nestjs/swagger';

export class CreateRoleDto {
  @ApiProperty({ example: 'ROLE_ADMIN' })
  @IsString() @IsNotEmpty()
  roleName: string;
}

export class UpdateRoleDto extends PartialType(CreateRoleDto) {}
