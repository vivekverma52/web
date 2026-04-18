import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Turret, CallState } from '../../entities/turret.entity';
import { CallAudit } from '../../entities/call-audit.entity';
import { CrmDeal } from '../../entities/crm-deal.entity';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(Turret) private turretRepo: Repository<Turret>,
    @InjectRepository(CallAudit) private callAuditRepo: Repository<CallAudit>,
    @InjectRepository(CrmDeal) private crmDealRepo: Repository<CrmDeal>,
  ) {}

  async getSummary() {
    const [turrets, totalTurrets] = await this.turretRepo.findAndCount();

    const activeTurrets = turrets.filter((t) => t.active).length;
    const inactiveTurrets = totalTurrets - activeTurrets;

    const callStateBreakdown = {
      [CallState.IDLE]: 0,
      [CallState.RINGING]: 0,
      [CallState.CONVERSATION]: 0,
      [CallState.HOLD]: 0,
    };

    turrets.forEach((t) => {
      if (t.active && callStateBreakdown[t.callState] !== undefined) {
        callStateBreakdown[t.callState]++;
      }
    });

    const activityTimeline = await this.getActivityTimeline();
    const topDealers = await this.getTopDealers();

    return {
      totalTurrets,
      activeTurrets,
      inactiveTurrets,
      callStateBreakdown,
      activityTimeline,
      topDealers,
    };
  }

  private async getActivityTimeline() {
    const since = new Date();
    since.setHours(since.getHours() - 24);

    const audits = await this.callAuditRepo
      .createQueryBuilder('ca')
      .select("DATE_FORMAT(ca.start_time, '%Y-%m-%d %H:00:00')", 'hour')
      .addSelect('COUNT(*)', 'count')
      .where('ca.start_time >= :since', { since })
      .groupBy('hour')
      .orderBy('hour', 'ASC')
      .getRawMany();

    return audits;
  }

  private async getTopDealers() {
    return this.crmDealRepo
      .createQueryBuilder('d')
      .select('d.contactName', 'name')
      .addSelect('COUNT(*)', 'dealCount')
      .addSelect('SUM(d.amount)', 'totalAmount')
      .groupBy('d.contactName')
      .orderBy('dealCount', 'DESC')
      .limit(5)
      .getRawMany();
  }
}
