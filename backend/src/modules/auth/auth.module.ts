import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { SeedService } from './seed.service';
import { JwtStrategy } from './strategies/jwt.strategy';
import { User } from '../../entities/user.entity';
import { Role } from '../../entities/role.entity';
import { Permission } from '../../entities/permission.entity';
import { RolePermission } from '../../entities/role-permission.entity';
import { RefreshToken } from '../../entities/refresh-token.entity';
import { TurretLoginLogout } from '../../entities/turret-login-logout.entity';
import { Location } from '../../entities/location.entity';
import { Turret } from '../../entities/turret.entity';
import { IpPhone } from '../../entities/ip-phone.entity';
import { HostIpConfig } from '../../entities/host-ip-config.entity';
import { CallAudit } from '../../entities/call-audit.entity';
import { IpPhoneAudit } from '../../entities/ip-phone-audit.entity';
import { IpPhoneDisconnect } from '../../entities/ip-phone-disconnect.entity';
import { TurretDisconnect } from '../../entities/turret-disconnect.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      User, Role, Permission, RolePermission, RefreshToken, TurretLoginLogout,
      Location, Turret, IpPhone, HostIpConfig, CallAudit,
      IpPhoneAudit, IpPhoneDisconnect, TurretDisconnect,
    ]),
    PassportModule,
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get('JWT_SECRET'),
        signOptions: { expiresIn: configService.get('JWT_EXPIRES_IN', '1h') },
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, JwtStrategy, SeedService],
  exports: [AuthService],
})
export class AuthModule {}
