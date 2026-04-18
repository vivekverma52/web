import { Module } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ScheduleModule } from '@nestjs/schedule';
import { APP_GUARD, APP_FILTER } from '@nestjs/core';

import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { GlobalExceptionFilter } from './common/filters/http-exception.filter';

import { AuthModule } from './modules/auth/auth.module';
import { UsersModule } from './modules/users/users.module';
import { RolesModule } from './modules/roles/roles.module';
import { PermissionsModule } from './modules/permissions/permissions.module';
import { RolePermissionsModule } from './modules/role-permissions/role-permissions.module';
import { LocationsModule } from './modules/locations/locations.module';
import { TurretsModule } from './modules/turrets/turrets.module';
import { DevicesModule } from './modules/devices/devices.module';
import { HostConfigsModule } from './modules/host-configs/host-configs.module';
import { DashboardModule } from './modules/dashboard/dashboard.module';
import { ReportsModule } from './modules/reports/reports.module';
import { WebsocketModule } from './modules/websocket/websocket.module';
import { CrmModule } from './modules/crm/crm.module';

import { User } from './entities/user.entity';
import { Role } from './entities/role.entity';
import { Permission } from './entities/permission.entity';
import { RolePermission } from './entities/role-permission.entity';
import { RefreshToken } from './entities/refresh-token.entity';
import { Location } from './entities/location.entity';
import { Turret } from './entities/turret.entity';
import { IpPhone } from './entities/ip-phone.entity';
import { HostIpConfig } from './entities/host-ip-config.entity';
import { CallAudit } from './entities/call-audit.entity';
import { TurretLoginLogout } from './entities/turret-login-logout.entity';
import { IpPhoneAudit } from './entities/ip-phone-audit.entity';
import { IpPhoneDisconnect } from './entities/ip-phone-disconnect.entity';
import { TurretDisconnect } from './entities/turret-disconnect.entity';
import { CrmDeal } from './entities/crm-deal.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ScheduleModule.forRoot(),
    TypeOrmModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        type: 'mysql',
        host: configService.get('DB_HOST', 'localhost'),
        port: +configService.get('DB_PORT', '3306'),
        username: configService.get('DB_USERNAME', 'root'),
        password: configService.get('DB_PASSWORD', ''),
        database: configService.get('DB_DATABASE', 'turret_db'),
        entities: [
          User, Role, Permission, RolePermission, RefreshToken,
          Location, Turret, IpPhone, HostIpConfig, CallAudit,
          TurretLoginLogout, IpPhoneAudit, IpPhoneDisconnect,
          TurretDisconnect, CrmDeal,
        ],
        synchronize: configService.get('NODE_ENV') !== 'production',
        charset: 'utf8mb4',
        timezone: 'Z',
        logging: ['error', 'warn'],
      }),
      inject: [ConfigService],
    }),
    AuthModule,
    UsersModule,
    RolesModule,
    PermissionsModule,
    RolePermissionsModule,
    LocationsModule,
    TurretsModule,
    DevicesModule,
    HostConfigsModule,
    DashboardModule,
    ReportsModule,
    WebsocketModule,
    CrmModule,
  ],
  providers: [
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    { provide: APP_FILTER, useClass: GlobalExceptionFilter },
  ],
})
export class AppModule {}
