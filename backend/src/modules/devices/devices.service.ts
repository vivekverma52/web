import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IpPhone } from '../../entities/ip-phone.entity';
import { Location } from '../../entities/location.entity';
import { IpPhoneDisconnect } from '../../entities/ip-phone-disconnect.entity';
import { CreateDeviceDto, UpdateDeviceDto } from './dto/device.dto';
import { WebsocketService } from '../websocket/websocket.service';

@Injectable()
export class DevicesService {
  constructor(
    @InjectRepository(IpPhone) private phoneRepo: Repository<IpPhone>,
    @InjectRepository(Location) private locationRepo: Repository<Location>,
    @InjectRepository(IpPhoneDisconnect) private disconnectRepo: Repository<IpPhoneDisconnect>,
    private wsService: WebsocketService,
  ) {}

  findAll() {
    return this.phoneRepo.find({ relations: ['location'] });
  }

  async findOne(id: number) {
    const phone = await this.phoneRepo.findOne({ where: { id }, relations: ['location'] });
    if (!phone) throw new NotFoundException(`IP Phone ${id} not found`);
    return phone;
  }

  async create(dto: CreateDeviceDto) {
    const phone = this.phoneRepo.create(dto);
    if (dto.locationId) {
      phone.location = await this.locationRepo.findOne({ where: { id: dto.locationId } });
    }
    return this.phoneRepo.save(phone);
  }

  async update(id: number, dto: UpdateDeviceDto) {
    const phone = await this.findOne(id);

    const wasOnline = phone.status !== 'Offline';
    if (dto.locationId !== undefined) {
      phone.location = dto.locationId
        ? await this.locationRepo.findOne({ where: { id: dto.locationId } })
        : null;
    }
    Object.assign(phone, dto);
    const saved = await this.phoneRepo.save(phone);

    if (wasOnline && saved.status === 'Offline') {
      await this.disconnectRepo.save(
        this.disconnectRepo.create({
          ipPhone: saved,
          ipPhoneName: saved.name,
          disconnectTime: new Date(),
        }),
      );
      this.wsService.broadcastDisconnect({
        deviceType: 'IP_PHONE',
        deviceId: id,
        deviceName: saved.name,
        disconnectTime: new Date(),
      });
    }

    return saved;
  }

  async remove(id: number) {
    const phone = await this.findOne(id);
    await this.phoneRepo.remove(phone);
  }
}
