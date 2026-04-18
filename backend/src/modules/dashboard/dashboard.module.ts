import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DashboardController } from './dashboard.controller';
import { DashboardService } from './dashboard.service';
import { Turret } from '../../entities/turret.entity';
import { CallAudit } from '../../entities/call-audit.entity';
import { CrmDeal } from '../../entities/crm-deal.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Turret, CallAudit, CrmDeal])],
  controllers: [DashboardController],
  providers: [DashboardService],
})
export class DashboardModule {}
