import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../../entities/user.entity';
import { Role } from '../../entities/role.entity';
import { Location } from '../../entities/location.entity';
import { CreateUserDto } from './dto/create-user.dto';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Role) private roleRepo: Repository<Role>,
    @InjectRepository(Location) private locationRepo: Repository<Location>,
  ) {}

  async findAll(search?: string) {
    const where = search ? [{ username: Like(`%${search}%`) }, { name: Like(`%${search}%`) }] : {};
    return this.userRepo.find({ where, relations: ['roles', 'location'] });
  }

  async findOne(id: number) {
    const user = await this.userRepo.findOne({ where: { id }, relations: ['roles', 'location'] });
    if (!user) throw new NotFoundException(`User ${id} not found`);
    return user;
  }

  async findByUsername(username: string) {
    const user = await this.userRepo.findOne({ where: { username }, relations: ['roles', 'location'] });
    if (!user) throw new NotFoundException(`User ${username} not found`);
    const d = new Date(user.createdOn);
    return {
      id: user.id,
      name: user.name,
      username: user.username,
      phoneNo: user.phoneNo,
      turretName: user.turretName || null,
      gender: user.gender,
      locationId: user.location?.id || null,
      createdOn: [d.getFullYear(), d.getMonth() + 1, d.getDate(), d.getHours(), d.getMinutes(), d.getSeconds()],
      roleIds: user.roles?.map((r) => r.id) || [],
      roleName: user.roles?.map((r) => r.roleName) || [],
      active: user.active,
    };
  }

  async create(dto: CreateUserDto) {
    const exists = await this.userRepo.findOne({ where: { username: dto.username } });
    if (exists) throw new ConflictException('Username already taken');

    const hashed = await bcrypt.hash(dto.password, 12);
    const user = this.userRepo.create({ ...dto, password: hashed });

    if (dto.locationId) {
      user.location = await this.locationRepo.findOne({ where: { id: dto.locationId } });
    }
    if (dto.roleIds?.length) {
      user.roles = await this.roleRepo.findByIds(dto.roleIds);
    }

    return this.userRepo.save(user);
  }

  async update(id: number, dto: UpdateUserDto) {
    const user = await this.findOne(id);

    if (dto.password) {
      dto.password = await bcrypt.hash(dto.password, 12);
    }
    if (dto.locationId !== undefined) {
      user.location = dto.locationId
        ? await this.locationRepo.findOne({ where: { id: dto.locationId } })
        : null;
    }
    if (dto.roleIds !== undefined) {
      user.roles = dto.roleIds.length ? await this.roleRepo.findByIds(dto.roleIds) : [];
    }

    Object.assign(user, dto);
    return this.userRepo.save(user);
  }

  async remove(id: number) {
    const user = await this.findOne(id);
    user.active = false;
    await this.userRepo.save(user);
  }
}
