import { IsNumber, IsNotEmpty, IsArray } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AssignPermissionDto {
  @ApiProperty()
  @IsNumber() @IsNotEmpty()
  roleId: number;

  @ApiProperty()
  @IsNumber() @IsNotEmpty()
  permissionId: number;
}

export class BulkAssignPermissionsDto {
  @ApiProperty()
  @IsNumber() @IsNotEmpty()
  roleId: number;

  @ApiProperty({ type: [Number] })
  @IsArray()
  permissionIds: number[];
}
