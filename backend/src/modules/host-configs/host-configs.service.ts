import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { HostIpConfig } from '../../entities/host-ip-config.entity';
import { CreateHostConfigDto, UpdateHostConfigDto } from './dto/host-config.dto';

@Injectable()
export class HostConfigsService {
  constructor(@InjectRepository(HostIpConfig) private configRepo: Repository<HostIpConfig>) {}

  findAll() {
    return this.configRepo.find();
  }

  async findOne(id: number) {
    const config = await this.configRepo.findOne({ where: { id } });
    if (!config) throw new NotFoundException(`Host config ${id} not found`);
    return config;
  }

  async findByIp(ip: string) {
    const config = await this.configRepo.findOne({ where: { ipAddress: ip } });
    if (!config) throw new NotFoundException(`Config with IP ${ip} not found`);
    return config;
  }

  create(dto: CreateHostConfigDto) {
    return this.configRepo.save(this.configRepo.create(dto));
  }

  async update(id: number, dto: UpdateHostConfigDto) {
    const config = await this.findOne(id);
    Object.assign(config, dto);
    return this.configRepo.save(config);
  }

  async remove(id: number) {
    const config = await this.findOne(id);
    await this.configRepo.remove(config);
  }
}
