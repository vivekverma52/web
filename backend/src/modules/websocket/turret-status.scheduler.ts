import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Turret } from '../../entities/turret.entity';
import { WebsocketService } from './websocket.service';

@Injectable()
export class TurretStatusScheduler {
  private readonly logger = new Logger(TurretStatusScheduler.name);

  constructor(
    @InjectRepository(Turret) private turretRepo: Repository<Turret>,
    private wsService: WebsocketService,
  ) {}

  @Cron(CronExpression.EVERY_10_SECONDS)
  async pushTurretStatuses() {
    const turrets = await this.turretRepo.find({ where: { active: true } });
    if (turrets.length > 0) {
      this.wsService.broadcastAllTurretStatuses(turrets);
    }
  }
}
