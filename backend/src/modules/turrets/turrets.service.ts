import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { parse } from 'csv-parse/sync';
import { Turret, CallState } from '../../entities/turret.entity';
import { Location } from '../../entities/location.entity';
import { TurretDisconnect } from '../../entities/turret-disconnect.entity';
import { CreateTurretDto, UpdateTurretDto } from './dto/turret.dto';
import { WebsocketService } from '../websocket/websocket.service';

@Injectable()
export class TurretsService {
  constructor(
    @InjectRepository(Turret) private turretRepo: Repository<Turret>,
    @InjectRepository(Location) private locationRepo: Repository<Location>,
    @InjectRepository(TurretDisconnect) private disconnectRepo: Repository<TurretDisconnect>,
    private wsService: WebsocketService,
  ) {}

  async findAll() {
    const turrets = await this.turretRepo.find({ where: { active: true }, relations: ['location'] });
    return turrets.map((t) => ({
      id: t.id,
      turretId: t.name,
      turretName: t.name,
      name: t.name,
      ip: t.ipAddress,
      notificationIP: t.ipAddress,
      port: t.port,
      subscribePort: t.port ? t.port + 1 : 5061,
      profileName: `Profile-${t.name}`,
      noOfChannel: t.totalLines,
      isActive: t.active,
      isDeleted: !t.active,
      callState: t.callState,
      officeLocation: t.location?.name || '',
      latitude: t.latitude?.toString() || null,
      longitude: t.longitude?.toString() || null,
      channels: [],
    }));
  }

  async findActive() {
    const turrets = await this.turretRepo.find({ where: { active: true }, relations: ['location'] });
    return turrets.map((t) => ({
      id: t.id,
      turretName: t.name,
      ip: t.ipAddress,
      notificationIp: t.ipAddress,
      port: t.port,
      isActive: t.active,
      noOfChannel: t.totalLines,
      profileName: `Profile-${t.name}`,
      callState: t.callState,
      officeLocation: t.location?.name || '',
      latitude: t.latitude,
      longitude: t.longitude,
      callDirection: 'INCOMING',
    }));
  }

  async findActiveByCoordinates(lat: number, lon: number, radiusKm = 10) {
    const turrets = await this.turretRepo.find({ where: { active: true } });
    return turrets.filter((t) => {
      if (!t.latitude || !t.longitude) return false;
      const dist = this.haversine(lat, lon, +t.latitude, +t.longitude);
      return dist <= radiusKm;
    });
  }

  async findOne(id: number) {
    const t = await this.turretRepo.findOne({ where: { id }, relations: ['location'] });
    if (!t) throw new NotFoundException(`Turret ${id} not found`);
    return t;
  }

  async findByName(name: string) {
    const t = await this.turretRepo.findOne({ where: { name }, relations: ['location'] });
    if (!t) throw new NotFoundException(`Turret ${name} not found`);
    return {
      id: t.id,
      ip: t.ipAddress,
      turretName: t.name,
      notificationIp: t.ipAddress,
      port: t.port,
      profileName: `Profile-${t.name}`,
      subscribePort: t.port ? t.port + 1 : 5061,
      turretId: t.name,
      noOfChannel: t.totalLines,
      isActive: t.active,
      isDeleted: !t.active,
      longitude: t.longitude?.toString() || '77.2090',
      latitude: t.latitude?.toString() || '28.6139',
      office_location: t.location?.name || null,
    };
  }

  async create(dto: CreateTurretDto & Record<string, any>) {
    const turret = this.turretRepo.create({
      name: dto.name || dto.turretName,
      ipAddress: dto.ipAddress || dto.ip || dto.notificationIP,
      port: dto.port ? +dto.port : 5060,
      totalLines: dto.totalLines || (dto.noOfChannel ? +dto.noOfChannel : 1),
      latitude: dto.latitude ? +dto.latitude : null,
      longitude: dto.longitude ? +dto.longitude : null,
      description: dto.description || null,
      active: dto.active !== undefined ? dto.active : true,
      callState: dto.callState || CallState.IDLE,
    });
    if (dto.locationId) {
      turret.location = await this.locationRepo.findOne({ where: { id: dto.locationId } });
    }
    return this.turretRepo.save(turret);
  }

  async update(id: number, dto: UpdateTurretDto & Record<string, any>) {
    const turret = await this.findOne(id);
    if (dto.locationId !== undefined) {
      turret.location = dto.locationId
        ? await this.locationRepo.findOne({ where: { id: dto.locationId } })
        : null;
    }
    // Map frontend field aliases to entity fields
    if (dto.ip !== undefined) turret.ipAddress = dto.ip;
    if (dto.notificationIP !== undefined) turret.ipAddress = dto.notificationIP;
    if (dto.noOfChannel !== undefined) turret.totalLines = +dto.noOfChannel;
    if (dto.turretName !== undefined) turret.name = dto.turretName;
    Object.assign(turret, {
      ...(dto.name !== undefined && { name: dto.name }),
      ...(dto.ipAddress !== undefined && { ipAddress: dto.ipAddress }),
      ...(dto.port !== undefined && { port: +dto.port }),
      ...(dto.totalLines !== undefined && { totalLines: dto.totalLines }),
      ...(dto.latitude !== undefined && { latitude: dto.latitude }),
      ...(dto.longitude !== undefined && { longitude: dto.longitude }),
      ...(dto.description !== undefined && { description: dto.description }),
      ...(dto.active !== undefined && { active: dto.active }),
      ...(dto.callState !== undefined && { callState: dto.callState }),
    });
    const saved = await this.turretRepo.save(turret);
    this.wsService.broadcastTurretStatus(saved);
    return saved;
  }

  async remove(id: number) {
    const turret = await this.findOne(id);
    turret.active = false;
    const saved = await this.turretRepo.save(turret);

    await this.disconnectRepo.save(
      this.disconnectRepo.create({
        turret: saved,
        turretName: saved.name,
        disconnectTime: new Date(),
        reason: 'Deleted',
      }),
    );

    this.wsService.broadcastDisconnect({
      deviceType: 'TURRET',
      deviceId: id,
      deviceName: turret.name,
      disconnectTime: new Date(),
    });
  }

  async bulkUploadCsv(fileBuffer: Buffer) {
    const records = parse(fileBuffer, { columns: true, skip_empty_lines: true, trim: true });
    const results = { successCount: 0, errors: [] as string[] };

    for (let i = 0; i < records.length; i++) {
      const row = records[i];
      try {
        const turret = this.turretRepo.create({
          name: row.name,
          ipAddress: row.ip_address,
          port: row.port ? +row.port : 5060,
          latitude: row.latitude ? +row.latitude : null,
          longitude: row.longitude ? +row.longitude : null,
          totalLines: row.total_lines ? +row.total_lines : 1,
          description: row.description || null,
          active: true,
          callState: CallState.IDLE,
        });

        if (row.location_id) {
          turret.location = await this.locationRepo.findOne({ where: { id: +row.location_id } });
        }

        await this.turretRepo.save(turret);
        results.successCount++;
      } catch (err) {
        results.errors.push(`Row ${i + 2}: ${err.message}`);
      }
    }

    return results;
  }

  async updateCallState(id: number, callState: CallState) {
    await this.turretRepo.update(id, { callState });
    const turret = await this.findOne(id);
    this.wsService.broadcastTurretStatus(turret);
    return turret;
  }

  private haversine(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371;
    const dLat = this.toRad(lat2 - lat1);
    const dLon = this.toRad(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(this.toRad(lat1)) * Math.cos(this.toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  private toRad(deg: number) {
    return (deg * Math.PI) / 180;
  }
}
