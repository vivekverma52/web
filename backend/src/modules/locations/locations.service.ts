import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Location } from '../../entities/location.entity';

@Injectable()
export class LocationsService {
  constructor(@InjectRepository(Location) private locationRepo: Repository<Location>) {}

  findAll() {
    return this.locationRepo.find({ where: { active: true } });
  }

  async findOne(id: number) {
    const loc = await this.locationRepo.findOne({ where: { id } });
    if (!loc) throw new NotFoundException(`Location ${id} not found`);
    return loc;
  }

  create(dto: Partial<Location>) {
    return this.locationRepo.save(this.locationRepo.create(dto));
  }

  async update(id: number, dto: Partial<Location>) {
    const loc = await this.findOne(id);
    Object.assign(loc, dto);
    return this.locationRepo.save(loc);
  }

  async remove(id: number) {
    const loc = await this.findOne(id);
    loc.active = false;
    await this.locationRepo.save(loc);
  }
}
