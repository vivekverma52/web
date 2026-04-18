import {
  Controller, Get, Post, Delete, Body, Query, ParseIntPipe, HttpCode, HttpStatus,
} from '@nestjs/common';
import { ApiTags, ApiBearerAuth, ApiQuery } from '@nestjs/swagger';
import { RolePermissionsService } from './role-permissions.service';
import { AssignPermissionDto, BulkAssignPermissionsDto } from './dto/role-permission.dto';

@ApiTags('Role Permissions')
@ApiBearerAuth()
@Controller('role-permissions')
export class RolePermissionsController {
  constructor(private service: RolePermissionsService) {}

  @Get()
  @ApiQuery({ name: 'roleId', required: false })
  getAll(@Query('roleId') roleId?: string) {
    if (roleId) return this.service.getByRole(+roleId);
    return this.service.getAll();
  }

  @Post()
  assign(@Body() dto: AssignPermissionDto) {
    return this.service.assign(dto);
  }

  @Post('bulk')
  bulkAssign(@Body() dto: BulkAssignPermissionsDto) {
    return this.service.bulkAssign(dto);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiQuery({ name: 'roleId', required: true })
  @ApiQuery({ name: 'permissionId', required: true })
  remove(
    @Query('roleId', ParseIntPipe) roleId: number,
    @Query('permissionId', ParseIntPipe) permissionId: number,
  ) {
    return this.service.remove(roleId, permissionId);
  }
}
