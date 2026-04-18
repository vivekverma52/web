import {
  Injectable, UnauthorizedException, BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import * as bcrypt from 'bcrypt';
import { v4 as uuidv4 } from 'uuid';
import { User } from '../../entities/user.entity';
import { RefreshToken } from '../../entities/refresh-token.entity';
import { TurretLoginLogout } from '../../entities/turret-login-logout.entity';
import { RolePermission } from '../../entities/role-permission.entity';
import { LoginDto } from './dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(RefreshToken) private refreshTokenRepo: Repository<RefreshToken>,
    @InjectRepository(TurretLoginLogout) private sessionRepo: Repository<TurretLoginLogout>,
    @InjectRepository(RolePermission) private rpRepo: Repository<RolePermission>,
    private jwtService: JwtService,
    private configService: ConfigService,
  ) {}

  async login(dto: LoginDto) {
    const user = await this.userRepo.findOne({
      where: { username: dto.username },
      select: ['id', 'username', 'password', 'name', 'phoneNo', 'gender', 'active', 'createdOn'],
      relations: ['roles', 'location'],
    });

    if (!user || !user.active) throw new UnauthorizedException('Invalid credentials');

    const valid = await bcrypt.compare(dto.password, user.password);
    if (!valid) throw new UnauthorizedException('Invalid credentials');

    const tokens = await this.generateTokens(user);

    await this.sessionRepo.save(
      this.sessionRepo.create({ user, loginTime: new Date() }),
    );

    const permissions = await this.getUserPermissions(user);
    const { password, ...userOut } = user as any;

    return {
      ...tokens,
      token_type: 'Bearer',
      refresh_expires_in: 604800,
      user: {
        ...userOut,
        locationId: user.location?.id ?? null,
        roles: user.roles?.map((r) => r.roleName) ?? [],
        roleIds: user.roles?.map((r) => r.id) ?? [],
        roleName: user.roles?.map((r) => r.roleName) ?? [],
        permissions,
      },
    };
  }

  async refresh(refreshTokenStr: string) {
    const stored = await this.refreshTokenRepo.findOne({
      where: { token: refreshTokenStr },
      relations: ['user'],
    });

    if (!stored || stored.revoked || stored.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    stored.revoked = true;
    await this.refreshTokenRepo.save(stored);

    return this.generateTokens(stored.user);
  }

  async logout(refreshTokenStr: string) {
    const stored = await this.refreshTokenRepo.findOne({
      where: { token: refreshTokenStr },
      relations: ['user'],
    });

    if (stored) {
      stored.revoked = true;
      await this.refreshTokenRepo.save(stored);

      const openSession = await this.sessionRepo.findOne({
        where: { user: { id: stored.user.id }, logoutTime: null },
        order: { loginTime: 'DESC' },
      });

      if (openSession) {
        const loginTime = new Date(openSession.loginTime).getTime();
        openSession.logoutTime = new Date();
        openSession.sessionDurationSec = Math.floor((Date.now() - loginTime) / 1000);
        await this.sessionRepo.save(openSession);
      }
    }
  }

  private async getUserPermissions(user: User): Promise<string[]> {
    if (!user.roles?.length) return [];
    const roleIds = user.roles.map((r) => r.id);
    const rps = await this.rpRepo.find({
      where: roleIds.map((id) => ({ role: { id } })),
      relations: ['permission'],
    });
    return [...new Set(rps.map((rp) => rp.permission.permissionName))];
  }

  private async generateTokens(user: User) {
    const payload = { sub: user.id, username: user.username };

    const access_token = this.jwtService.sign(payload, {
      secret: this.configService.get('JWT_SECRET'),
      expiresIn: this.configService.get('JWT_EXPIRES_IN', '1h'),
    });

    const refreshExpiresDays = 7;
    const expiresAt = new Date();
    expiresAt.setDate(expiresAt.getDate() + refreshExpiresDays);

    const refresh_token = uuidv4();
    await this.refreshTokenRepo.save(
      this.refreshTokenRepo.create({ token: refresh_token, user, expiresAt }),
    );

    return { access_token, refresh_token, expires_in: 3600 };
  }
}
