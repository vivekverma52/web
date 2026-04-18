import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import { Permission } from '../../entities/permission.entity';
import { CreatePermissionDto, UpdatePermissionDto } from './dto/permission.dto';

const DEFAULT_PAGES = [
  '/turret-location', '/dashboard', '/analytics', '/devices',
  '/host-config', '/user-management', '/profile', '/alerts', '/settings',
  '/reports/call-audit', '/reports/login-logout-audit',
  '/reports/ip-phone-audit', '/reports/ip-phone-disconnect', '/reports/turret-disconnect',
];

@Injectable()
export class PermissionsService {
  constructor(@InjectRepository(Permission) private permRepo: Repository<Permission>) {}

  findAll(search?: string) {
    const where = search ? { permissionName: Like(`%${search}%`) } : {};
    return this.permRepo.find({ where });
  }

  async findOne(id: number) {
    const perm = await this.permRepo.findOne({ where: { id } });
    if (!perm) throw new NotFoundException(`Permission ${id} not found`);
    return perm;
  }

  create(dto: CreatePermissionDto) {
    return this.permRepo.save(this.permRepo.create(dto));
  }

  async update(id: number, dto: UpdatePermissionDto) {
    const perm = await this.findOne(id);
    Object.assign(perm, dto);
    return this.permRepo.save(perm);
  }

  async remove(id: number) {
    const perm = await this.findOne(id);
    await this.permRepo.remove(perm);
  }

  async seedDefaultPermissions() {
    for (const page of DEFAULT_PAGES) {
      const exists = await this.permRepo.findOne({ where: { permissionName: page } });
      if (!exists) {
        await this.permRepo.save(this.permRepo.create({ permissionName: page, description: `Access to ${page}` }));
      }
    }
  }
}
