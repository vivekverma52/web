import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from '../../entities/user.entity';
import { Role } from '../../entities/role.entity';
import { Permission } from '../../entities/permission.entity';
import { RolePermission } from '../../entities/role-permission.entity';
import { Location } from '../../entities/location.entity';
import { Turret, CallState } from '../../entities/turret.entity';
import { IpPhone } from '../../entities/ip-phone.entity';
import { HostIpConfig } from '../../entities/host-ip-config.entity';
import { CallAudit } from '../../entities/call-audit.entity';
import { TurretLoginLogout } from '../../entities/turret-login-logout.entity';
import { IpPhoneAudit } from '../../entities/ip-phone-audit.entity';
import { IpPhoneDisconnect } from '../../entities/ip-phone-disconnect.entity';
import { TurretDisconnect } from '../../entities/turret-disconnect.entity';

const DEFAULT_PERMISSIONS = [
  '/turret-location', '/dashboard', '/analytics', '/devices',
  '/host-config', '/user-management', '/profile', '/alerts', '/settings',
  '/reports/call-audit', '/reports/login-logout-audit',
  '/reports/ip-phone-audit', '/reports/ip-phone-disconnect', '/reports/turret-disconnect',
];

const PARTY_NUMBERS = [
  '9801234567', '9807654321', '9812345678', '9876543210',
  '9823456789', '9834567890', '9845678901', '9856789012',
  '9867890123', '9878901234',
];

const DIRECTIONS = ['INCOMING', 'OUTGOING'];
const CALL_STATES = ['Completed', 'Missed', 'Active'];
const TURRET_NAMES = ['Turret-Alpha', 'Turret-Beta', 'Turret-Charlie', 'Turret-Delta', 'Turret-Echo', 'Turret-Foxtrot'];
const IP_PHONE_STATES = ['Idle', 'Ringing', 'Conversation', 'OnHold', 'Disconnected'];
const DISCONNECT_REASONS = ['Network timeout', 'User disconnect', 'Signal loss', 'Power failure', 'Maintenance'];

@Injectable()
export class SeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(SeedService.name);

  constructor(
    @InjectRepository(User) private userRepo: Repository<User>,
    @InjectRepository(Role) private roleRepo: Repository<Role>,
    @InjectRepository(Permission) private permRepo: Repository<Permission>,
    @InjectRepository(RolePermission) private rpRepo: Repository<RolePermission>,
    @InjectRepository(Location) private locationRepo: Repository<Location>,
    @InjectRepository(Turret) private turretRepo: Repository<Turret>,
    @InjectRepository(IpPhone) private ipPhoneRepo: Repository<IpPhone>,
    @InjectRepository(HostIpConfig) private hostConfigRepo: Repository<HostIpConfig>,
    @InjectRepository(CallAudit) private callAuditRepo: Repository<CallAudit>,
    @InjectRepository(TurretLoginLogout) private sessionRepo: Repository<TurretLoginLogout>,
    @InjectRepository(IpPhoneAudit) private ipPhoneAuditRepo: Repository<IpPhoneAudit>,
    @InjectRepository(IpPhoneDisconnect) private ipPhoneDisconnectRepo: Repository<IpPhoneDisconnect>,
    @InjectRepository(TurretDisconnect) private turretDisconnectRepo: Repository<TurretDisconnect>,
  ) {}

  async onApplicationBootstrap() {
    await this.seedPermissions();
    await this.seedRoles();
    await this.seedLocations();
    await this.seedAdminUser();
    await this.seedExtraUsers();
    await this.seedIpPhones();
    await this.seedHostConfigs();
    await this.seedReportData();
  }

  private async seedPermissions() {
    for (const page of DEFAULT_PERMISSIONS) {
      const exists = await this.permRepo.findOne({ where: { permissionName: page } });
      if (!exists) {
        await this.permRepo.save(
          this.permRepo.create({ permissionName: page, description: `Access to ${page}` }),
        );
        this.logger.log(`Seeded permission: ${page}`);
      }
    }
  }

  private async seedRoles() {
    const adminRole = await this.ensureRole('ROLE_ADMIN');
    const userRole = await this.ensureRole('ROLE_USER');

    const allPerms = await this.permRepo.find();
    for (const perm of allPerms) {
      const exists = await this.rpRepo.findOne({
        where: { role: { id: adminRole.id }, permission: { id: perm.id } },
      });
      if (!exists) {
        await this.rpRepo.save(this.rpRepo.create({ role: adminRole, permission: perm }));
      }
    }

    const basicPages = ['/dashboard', '/turret-location', '/profile'];
    for (const page of basicPages) {
      const perm = await this.permRepo.findOne({ where: { permissionName: page } });
      if (perm) {
        const exists = await this.rpRepo.findOne({
          where: { role: { id: userRole.id }, permission: { id: perm.id } },
        });
        if (!exists) {
          await this.rpRepo.save(this.rpRepo.create({ role: userRole, permission: perm }));
        }
      }
    }
  }

  private async ensureRole(roleName: string): Promise<Role> {
    let role = await this.roleRepo.findOne({ where: { roleName } });
    if (!role) {
      role = await this.roleRepo.save(this.roleRepo.create({ roleName }));
      this.logger.log(`Seeded role: ${roleName}`);
    }
    return role;
  }

  private async seedLocations() {
    const locations = [
      { name: 'Floor 1 - HQ', latitude: 28.6139, longitude: 77.2090 },
      { name: 'Floor 2 - HQ', latitude: 28.6145, longitude: 77.2095 },
      { name: 'Floor 3 - HQ', latitude: 28.6150, longitude: 77.2100 },
      { name: 'Floor 4 - HQ', latitude: 28.6155, longitude: 77.2105 },
      { name: 'Floor 5 - HQ', latitude: 28.6160, longitude: 77.2110 },
      { name: 'Floor 6 - HQ', latitude: 28.6165, longitude: 77.2115 },
      { name: 'Data Center', latitude: 28.6200, longitude: 77.2150 },
      { name: 'Remote Office', latitude: 28.6300, longitude: 77.2250 },
    ];

    for (const loc of locations) {
      const exists = await this.locationRepo.findOne({ where: { name: loc.name } });
      if (!exists) {
        await this.locationRepo.save(this.locationRepo.create(loc));
        this.logger.log(`Seeded location: ${loc.name}`);
      }
    }
  }

  private async seedAdminUser() {
    const exists = await this.userRepo.findOne({ where: { username: 'admin' } });
    if (exists) return;

    const adminRole = await this.roleRepo.findOne({ where: { roleName: 'ROLE_ADMIN' } });
    const hashed = await bcrypt.hash('admin123', 12);

    const admin = this.userRepo.create({
      username: 'admin',
      password: hashed,
      name: 'System Administrator',
      phoneNo: '9800000001',
      gender: 'Male',
      turretName: 'Turret-Alpha',
      active: true,
      roles: adminRole ? [adminRole] : [],
    });

    await this.userRepo.save(admin);
    this.logger.log('========================================');
    this.logger.log('  Default admin user created:');
    this.logger.log('  Username : admin');
    this.logger.log('  Password : admin123');
    this.logger.log('  !! Change password after first login !!');
    this.logger.log('========================================');
  }

  private async seedExtraUsers() {
    const userRole = await this.roleRepo.findOne({ where: { roleName: 'ROLE_USER' } });
    const adminRole = await this.roleRepo.findOne({ where: { roleName: 'ROLE_ADMIN' } });
    const location1 = await this.locationRepo.findOne({ where: { name: 'Floor 1 - HQ' } });

    const users = [
      { username: 'john.doe', name: 'John Doe', phone: '9801111111', gender: 'Male', turretName: 'Turret-Beta', role: userRole },
      { username: 'jane.smith', name: 'Jane Smith', phone: '9802222222', gender: 'Female', turretName: 'Turret-Charlie', role: userRole },
      { username: 'operator1', name: 'Operator One', phone: '9803333333', gender: 'Male', turretName: 'Turret-Delta', role: userRole },
      { username: 'supervisor', name: 'Floor Supervisor', phone: '9804444444', gender: 'Female', turretName: 'Turret-Echo', role: adminRole },
    ];

    for (const u of users) {
      const exists = await this.userRepo.findOne({ where: { username: u.username } });
      if (!exists) {
        const hashed = await bcrypt.hash('password123', 12);
        await this.userRepo.save(
          this.userRepo.create({
            username: u.username,
            password: hashed,
            name: u.name,
            phoneNo: u.phone,
            gender: u.gender,
            turretName: u.turretName,
            active: true,
            location: location1,
            roles: u.role ? [u.role] : [],
          }),
        );
        this.logger.log(`Seeded user: ${u.username}`);
      }
    }
  }

  private async seedIpPhones() {
    const count = await this.ipPhoneRepo.count();
    if (count > 0) return;

    const location1 = await this.locationRepo.findOne({ where: { name: 'Floor 1 - HQ' } });
    const location2 = await this.locationRepo.findOne({ where: { name: 'Floor 2 - HQ' } });

    const phones = [
      { name: 'IP-Phone-001', ipAddress: '192.168.10.101', extension: '1001', model: 'Cisco 8845', status: 'Online' },
      { name: 'IP-Phone-002', ipAddress: '192.168.10.102', extension: '1002', model: 'Cisco 8845', status: 'Online' },
      { name: 'IP-Phone-003', ipAddress: '192.168.10.103', extension: '1003', model: 'Polycom VVX500', status: 'Offline' },
      { name: 'IP-Phone-004', ipAddress: '192.168.10.104', extension: '1004', model: 'Polycom VVX500', status: 'Online' },
      { name: 'IP-Phone-005', ipAddress: '192.168.10.105', extension: '1005', model: 'Yealink T46S', status: 'Online' },
      { name: 'IP-Phone-006', ipAddress: '192.168.10.106', extension: '1006', model: 'Yealink T46S', status: 'Idle' },
      { name: 'IP-Phone-007', ipAddress: '192.168.10.107', extension: '1007', model: 'Cisco 7945', status: 'Online' },
      { name: 'IP-Phone-008', ipAddress: '192.168.10.108', extension: '1008', model: 'Cisco 7945', status: 'Offline' },
    ];

    for (let i = 0; i < phones.length; i++) {
      const p = phones[i];
      await this.ipPhoneRepo.save(
        this.ipPhoneRepo.create({
          name: p.name,
          ipAddress: p.ipAddress,
          extension: p.extension,
          model: p.model,
          status: p.status,
          active: p.status !== 'Offline',
          location: i < 4 ? location1 : location2,
        }),
      );
    }
    this.logger.log('Seeded 8 IP phones');
  }

  private async seedHostConfigs() {
    const count = await this.hostConfigRepo.count();
    if (count > 0) return;

    const configs = [
      { hostName: 'Primary SIP Server', ipAddress: '10.0.0.1', port: 5060, description: 'Main SIP proxy' },
      { hostName: 'Secondary SIP Server', ipAddress: '10.0.0.2', port: 5060, description: 'Failover SIP proxy' },
      { hostName: 'STUN Server', ipAddress: '10.0.1.1', port: 3478, description: 'NAT traversal' },
      { hostName: 'Media Gateway', ipAddress: '10.0.2.1', port: 5070, description: 'RTP media gateway' },
      { hostName: 'Recording Server', ipAddress: '10.0.3.1', port: 5080, description: 'Call recording' },
    ];

    for (const cfg of configs) {
      await this.hostConfigRepo.save(this.hostConfigRepo.create(cfg));
    }
    this.logger.log('Seeded 5 host configs');
  }

  private async seedReportData() {
    await this.seedCallAudit();
    await this.seedLoginLogout();
    await this.seedIpPhoneAudit();
    await this.seedIpPhoneDisconnect();
    await this.seedTurretDisconnect();
  }

  private async seedCallAudit() {
    const count = await this.callAuditRepo.count();
    if (count > 0) return;

    const turrets = await this.turretRepo.find({ where: { active: true } });
    if (!turrets.length) return;

    const now = new Date();
    const records: Partial<CallAudit>[] = [];

    for (let i = 0; i < 60; i++) {
      const start = new Date(now.getTime() - i * 12 * 60000); // every 12 minutes back
      const durationSec = 30 + Math.floor(Math.random() * 300);
      const end = new Date(start.getTime() + durationSec * 1000);
      const turret = turrets[i % turrets.length];
      const partyNo = PARTY_NUMBERS[i % PARTY_NUMBERS.length];
      const lineNo = `L${(i % 4) + 1}`;
      const direction = DIRECTIONS[i % 2];
      const state = CALL_STATES[i % 3];

      records.push(
        this.callAuditRepo.create({
          callId: `call-${Date.now()}-${i}`,
          turretName: turret.name,
          lineName: lineNo,
          partyNumber: partyNo,
          partyName: `Party ${partyNo.slice(-4)}`,
          contactName: `Contact ${i + 1}`,
          systemName: 'SIP-System-A',
          callDirection: direction,
          callState: state,
          startTime: start,
          endTime: state === 'Completed' ? end : null,
          callDuration: state === 'Completed' ? durationSec : null,
          turret,
        }),
      );
    }

    await this.callAuditRepo.save(records);
    this.logger.log('Seeded 60 call audit records');
  }

  private async seedLoginLogout() {
    const count = await this.sessionRepo.count();
    if (count > 0) return;

    const turrets = await this.turretRepo.find({ where: { active: true } });
    const users = await this.userRepo.find();
    if (!turrets.length || !users.length) return;

    const now = new Date();
    const records: Partial<TurretLoginLogout>[] = [];

    for (let i = 0; i < 40; i++) {
      const loginTime = new Date(now.getTime() - i * 30 * 60000);
      const isActive = i === 0;
      const logoutTime = isActive ? null : new Date(loginTime.getTime() + (20 + Math.random() * 40) * 60000);
      const turret = turrets[i % turrets.length];
      const user = users[i % users.length];
      const durationSec = logoutTime ? Math.round((logoutTime.getTime() - loginTime.getTime()) / 1000) : null;

      records.push(
        this.sessionRepo.create({
          turretName: turret.name,
          loginTime,
          logoutTime,
          loginState: 'Login',
          logoutState: logoutTime ? 'Logout' : 'N/A',
          sessionDuration: durationSec ? this.formatDuration(durationSec) : 'N/A',
          sessionDurationSec: durationSec,
          status: isActive ? 'Active' : 'Completed',
          turret,
          user,
        }),
      );
    }

    await this.sessionRepo.save(records);
    this.logger.log('Seeded 40 login/logout sessions');
  }

  private async seedIpPhoneAudit() {
    const count = await this.ipPhoneAuditRepo.count();
    if (count > 0) return;

    const ipPhones = await this.ipPhoneRepo.find();
    if (!ipPhones.length) return;

    const now = new Date();
    const records: Partial<IpPhoneAudit>[] = [];

    for (let i = 0; i < 40; i++) {
      const phone = ipPhones[i % ipPhones.length];
      const createdOn = new Date(now.getTime() - i * 20 * 60000);

      records.push(
        this.ipPhoneAuditRepo.create({
          deviceIdentifier: phone.ipAddress,
          callId: `call-phone-${Date.now()}-${i}`,
          partyNumber: PARTY_NUMBERS[i % PARTY_NUMBERS.length],
          state: IP_PHONE_STATES[i % IP_PHONE_STATES.length],
          callDisconnectDateTime: i % 3 !== 0 ? new Date(createdOn.getTime() + 60000) : null,
          eventType: i % 2 === 0 ? 'CALL_START' : 'CALL_END',
          details: `Event for ${phone.name}`,
          ipPhone: phone,
        }),
      );
    }

    await this.ipPhoneAuditRepo.save(records);
    this.logger.log('Seeded 40 IP phone audit records');
  }

  private async seedIpPhoneDisconnect() {
    const count = await this.ipPhoneDisconnectRepo.count();
    if (count > 0) return;

    const ipPhones = await this.ipPhoneRepo.find();
    if (!ipPhones.length) return;

    const now = new Date();
    const records: Partial<IpPhoneDisconnect>[] = [];

    for (let i = 0; i < 30; i++) {
      const phone = ipPhones[i % ipPhones.length];
      const disconnectTime = new Date(now.getTime() - i * 25 * 60000);
      const reconnectTime = new Date(disconnectTime.getTime() + (2 + Math.random() * 8) * 60000);

      records.push(
        this.ipPhoneDisconnectRepo.create({
          deviceIdentifier: phone.ipAddress,
          ipPhoneName: phone.name,
          callId: `call-disc-${Date.now()}-${i}`,
          partyNumber: PARTY_NUMBERS[i % PARTY_NUMBERS.length],
          reson: DISCONNECT_REASONS[i % DISCONNECT_REASONS.length],
          disconnectTime,
          reconnectTime,
          ipPhone: phone,
        }),
      );
    }

    await this.ipPhoneDisconnectRepo.save(records);
    this.logger.log('Seeded 30 IP phone disconnect records');
  }

  private async seedTurretDisconnect() {
    const count = await this.turretDisconnectRepo.count();
    if (count > 0) return;

    const turrets = await this.turretRepo.find({ where: { active: true } });
    if (!turrets.length) return;

    const now = new Date();
    const records: Partial<TurretDisconnect>[] = [];

    for (let i = 0; i < 30; i++) {
      const turret = turrets[i % turrets.length];
      const disconnectTime = new Date(now.getTime() - i * 35 * 60000);
      const reconnectTime = new Date(disconnectTime.getTime() + (1 + Math.random() * 10) * 60000);
      const lineNo = `L${(i % 4) + 1}`;

      records.push(
        this.turretDisconnectRepo.create({
          turretName: turret.name,
          callId: `call-turr-${Date.now()}-${i}`,
          lineNo,
          partyNumber: PARTY_NUMBERS[i % PARTY_NUMBERS.length],
          disconnectTime,
          reconnectTime,
          reason: DISCONNECT_REASONS[i % DISCONNECT_REASONS.length],
          turret,
        }),
      );
    }

    await this.turretDisconnectRepo.save(records);
    this.logger.log('Seeded 30 turret disconnect records');
  }

  private formatDuration(sec: number): string {
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) return `${h}h ${m}m ${s}s`;
    if (m > 0) return `${m}m ${s}s`;
    return `${s}s`;
  }
}
