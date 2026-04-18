import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { CrmController } from './crm.controller';
import { CrmService } from './crm.service';
import { CrmDeal } from '../../entities/crm-deal.entity';
import { Turret } from '../../entities/turret.entity';
import { WebsocketModule } from '../websocket/websocket.module';

@Module({
  imports: [TypeOrmModule.forFeature([CrmDeal, Turret]), WebsocketModule],
  controllers: [CrmController],
  providers: [CrmService],
})
export class CrmModule {}
