import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ReportsController } from './reports.controller';
import { ReportsService } from './reports.service';
import { CallAudit } from '../../entities/call-audit.entity';
import { TurretLoginLogout } from '../../entities/turret-login-logout.entity';
import { IpPhoneAudit } from '../../entities/ip-phone-audit.entity';
import { IpPhoneDisconnect } from '../../entities/ip-phone-disconnect.entity';
import { TurretDisconnect } from '../../entities/turret-disconnect.entity';

@Module({
  imports: [TypeOrmModule.forFeature([
    CallAudit, TurretLoginLogout, IpPhoneAudit, IpPhoneDisconnect, TurretDisconnect,
  ])],
  controllers: [ReportsController],
  providers: [ReportsService],
})
export class ReportsModule {}
