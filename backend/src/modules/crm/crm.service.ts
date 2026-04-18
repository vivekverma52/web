import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CrmDeal } from '../../entities/crm-deal.entity';
import { Turret } from '../../entities/turret.entity';
import { CreateCrmDealDto, UpdateCrmDealDto } from './dto/crm-deal.dto';
import { WebsocketService } from '../websocket/websocket.service';

@Injectable()
export class CrmService {
  constructor(
    @InjectRepository(CrmDeal) private dealRepo: Repository<CrmDeal>,
    @InjectRepository(Turret) private turretRepo: Repository<Turret>,
    private wsService: WebsocketService,
  ) {}

  findAll() {
    return this.dealRepo.find({ relations: ['turret'], order: { createdOn: 'DESC' } });
  }

  async create(dto: CreateCrmDealDto) {
    const deal = this.dealRepo.create(dto);
    if (dto.turretId) {
      deal.turret = await this.turretRepo.findOne({ where: { id: dto.turretId } });
    }
    const saved = await this.dealRepo.save(deal);

    this.wsService.broadcastCrmDeal({
      id: saved.id,
      dealTitle: saved.dealTitle,
      amount: saved.amount,
      currency: saved.currency,
      stage: saved.stage,
      contactName: saved.contactName,
    });

    return saved;
  }

  async update(id: number, dto: UpdateCrmDealDto) {
    await this.dealRepo.update(id, dto as any);
    return this.dealRepo.findOne({ where: { id }, relations: ['turret'] });
  }

  async remove(id: number) {
    await this.dealRepo.delete(id);
  }
}
