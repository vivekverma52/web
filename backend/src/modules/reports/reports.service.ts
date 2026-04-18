import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Between } from 'typeorm';
import { CallAudit } from '../../entities/call-audit.entity';
import { TurretLoginLogout } from '../../entities/turret-login-logout.entity';
import { IpPhoneAudit } from '../../entities/ip-phone-audit.entity';
import { IpPhoneDisconnect } from '../../entities/ip-phone-disconnect.entity';
import { TurretDisconnect } from '../../entities/turret-disconnect.entity';
import { CallAuditFilterDto } from './dto/call-audit-filter.dto';
import { PagedResponse } from '../../common/dto/paged-response.dto';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(CallAudit) private callAuditRepo: Repository<CallAudit>,
    @InjectRepository(TurretLoginLogout) private sessionRepo: Repository<TurretLoginLogout>,
    @InjectRepository(IpPhoneAudit) private ipPhoneAuditRepo: Repository<IpPhoneAudit>,
    @InjectRepository(IpPhoneDisconnect) private ipPhoneDisconnectRepo: Repository<IpPhoneDisconnect>,
    @InjectRepository(TurretDisconnect) private turretDisconnectRepo: Repository<TurretDisconnect>,
  ) {}

  async filterCallAudit(filter: CallAuditFilterDto) {
    const { page = 0, size = 20, startDate, endDate, turretId, turretName, lineName, line, partyNumber, callState } = filter;

    const qb = this.callAuditRepo
      .createQueryBuilder('ca')
      .leftJoinAndSelect('ca.turret', 'turret')
      .orderBy('ca.startTime', 'DESC')
      .skip(page * size)
      .take(size);

    if (startDate) qb.andWhere('ca.startTime >= :startDate', { startDate: new Date(startDate) });
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      qb.andWhere('ca.startTime <= :endDate', { endDate: end });
    }
    if (turretId) qb.andWhere('turret.id = :turretId', { turretId });
    if (turretName) qb.andWhere('ca.turretName LIKE :turretName', { turretName: `%${turretName}%` });
    if (lineName || line) qb.andWhere('ca.lineName LIKE :lineName', { lineName: `%${lineName || line}%` });
    if (partyNumber) qb.andWhere('ca.partyNumber LIKE :partyNumber', { partyNumber: `%${partyNumber}%` });
    if (callState) qb.andWhere('ca.callState = :callState', { callState });

    const [data, total] = await qb.getManyAndCount();
    return PagedResponse.of(data, total, page, size);
  }

  async getLoginLogoutSessions(startDate?: string, endDate?: string, page = 0, size = 10) {
    const qb = this.sessionRepo
      .createQueryBuilder('s')
      .leftJoinAndSelect('s.user', 'user')
      .leftJoinAndSelect('s.turret', 'turret')
      .orderBy('s.loginTime', 'DESC')
      .skip(page * size)
      .take(size);

    if (startDate) {
      qb.andWhere('s.loginTime >= :startDate', { startDate: new Date(startDate) });
    }
    if (endDate) {
      const end = new Date(endDate);
      end.setHours(23, 59, 59, 999);
      qb.andWhere('s.loginTime <= :endDate', { endDate: end });
    }

    const [sessions, total] = await qb.getManyAndCount();

    const content = sessions.map((s) => ({
      id: s.id,
      turretName: s.turretName || s.turret?.name || 'N/A',
      loginTime: this.toDateArray(s.loginTime),
      logoutTime: this.toDateArray(s.logoutTime),
      loginState: s.loginState || 'Login',
      logoutState: s.logoutState || 'N/A',
      sessionDuration: s.sessionDuration || this.calcDuration(s.loginTime, s.logoutTime),
      status: s.status || (s.logoutTime ? 'Completed' : 'Active'),
    }));

    const totalPages = Math.ceil(total / size);
    return {
      success: true,
      message: 'Sessions fetched successfully',
      data: {
        content,
        currentPage: page,
        totalPages,
        totalItems: total,
        pageSize: size,
        hasNext: page < totalPages - 1,
        hasPrevious: page > 0,
      },
    };
  }

  async getIpPhoneAudit() {
    return this.ipPhoneAuditRepo.find({
      relations: ['ipPhone'],
      order: { createdOn: 'DESC' },
    });
  }

  async getIpPhoneDisconnects() {
    return this.ipPhoneDisconnectRepo.find({
      relations: ['ipPhone'],
      order: { disconnectTime: 'DESC' },
    });
  }

  async getTurretDisconnects() {
    return this.turretDisconnectRepo.find({
      relations: ['turret'],
      order: { createdOn: 'DESC' },
    });
  }

  private toDateArray(date: Date | null | undefined): number[] | null {
    if (!date) return null;
    const d = new Date(date);
    return [
      d.getFullYear(),
      d.getMonth() + 1,
      d.getDate(),
      d.getHours(),
      d.getMinutes(),
      d.getSeconds(),
    ];
  }

  private calcDuration(start: Date | null, end: Date | null): string {
    if (!start || !end) return 'N/A';
    const diffMs = new Date(end).getTime() - new Date(start).getTime();
    if (diffMs < 0) return 'N/A';
    const h = Math.floor(diffMs / 3600000);
    const m = Math.floor((diffMs % 3600000) / 60000);
    const s = Math.floor((diffMs % 60000) / 1000);
    if (h > 0) return `${h}h ${m}m ${s}s`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
  }
}
