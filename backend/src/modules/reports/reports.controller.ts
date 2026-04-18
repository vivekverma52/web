import { Controller, Get, Query } from '@nestjs/common';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { ReportsService } from './reports.service';
import { CallAuditFilterDto } from './dto/call-audit-filter.dto';

@ApiTags('Reports')
@ApiBearerAuth()
@Controller()
export class ReportsController {
  constructor(private reportsService: ReportsService) {}

  @Get('audit/filter')
  filterCallAudit(@Query() filter: CallAuditFilterDto) {
    return this.reportsService.filterCallAudit(filter);
  }

  @Get('turret-login-logout/sessions')
  getLoginLogoutSessions(
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: string,
    @Query('size') size?: string,
  ) {
    return this.reportsService.getLoginLogoutSessions(
      startDate,
      endDate,
      page ? +page : 0,
      size ? +size : 10,
    );
  }

  @Get('ipPhoneAdit/getAllData')
  getIpPhoneAudit() {
    return this.reportsService.getIpPhoneAudit();
  }

  @Get('ipPhoneDisconnect/getAllData')
  getIpPhoneDisconnects() {
    return this.reportsService.getIpPhoneDisconnects();
  }

  @Get('turretDisconnect/getAllData')
  getTurretDisconnects() {
    return this.reportsService.getTurretDisconnects();
  }
}
