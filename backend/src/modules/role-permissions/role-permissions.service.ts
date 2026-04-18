import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { RolePermission } from '../../entities/role-permission.entity';
import { Role } from '../../entities/role.entity';
import { Permission } from '../../entities/permission.entity';
import { AssignPermissionDto, BulkAssignPermissionsDto } from './dto/role-permission.dto';

@Injectable()
export class RolePermissionsService {
  constructor(
    @InjectRepository(RolePermission) private rpRepo: Repository<RolePermission>,
    @InjectRepository(Role) private roleRepo: Repository<Role>,
    @InjectRepository(Permission) private permRepo: Repository<Permission>,
  ) {}

  async getByRole(roleId: number) {
    return this.rpRepo.find({
      where: { role: { id: roleId } },
      relations: ['permission', 'role'],
    });
  }

  async assign(dto: AssignPermissionDto) {
    const role = await this.roleRepo.findOne({ where: { id: dto.roleId } });
    if (!role) throw new NotFoundException('Role not found');

    const permission = await this.permRepo.findOne({ where: { id: dto.permissionId } });
    if (!permission) throw new NotFoundException('Permission not found');

    const exists = await this.rpRepo.findOne({ where: { role: { id: dto.roleId }, permission: { id: dto.permissionId } } });
    if (exists) return exists;

    return this.rpRepo.save(this.rpRepo.create({ role, permission }));
  }

  async bulkAssign(dto: BulkAssignPermissionsDto) {
    const role = await this.roleRepo.findOne({ where: { id: dto.roleId } });
    if (!role) throw new NotFoundException('Role not found');

    await this.rpRepo.delete({ role: { id: dto.roleId } });

    const results = [];
    for (const permId of dto.permissionIds) {
      const permission = await this.permRepo.findOne({ where: { id: permId } });
      if (permission) {
        results.push(await this.rpRepo.save(this.rpRepo.create({ role, permission })));
      }
    }
    return results;
  }

  async remove(roleId: number, permissionId: number) {
    await this.rpRepo.delete({ role: { id: roleId }, permission: { id: permissionId } });
  }

  async getAll() {
    return this.rpRepo.find({ relations: ['role', 'permission'] });
  }
}
