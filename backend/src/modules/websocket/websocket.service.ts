import { Injectable, Logger } from '@nestjs/common';
import { Turret } from '../../entities/turret.entity';

export interface DisconnectAlert {
  deviceType: 'TURRET' | 'IP_PHONE';
  deviceId: number;
  deviceName: string;
  disconnectTime: Date;
  reason?: string;
}

export interface CrmDealEvent {
  id?: number;
  dealTitle: string;
  amount?: number;
  currency?: string;
  stage?: string;
  contactName?: string;
}

@Injectable()
export class WebsocketService {
  private readonly logger = new Logger(WebsocketService.name);
  private stompService: any;

  setStompService(stompService: any) {
    this.stompService = stompService;
  }

  broadcastTurretStatus(turret: Turret) {
    if (!this.stompService) return;
    const message = {
      turretId: turret.id,
      turretName: turret.name,
      callState: turret.callState,
      ipAddress: turret.ipAddress,
      active: turret.active,
      timestamp: new Date().toISOString(),
    };
    this.stompService.broadcast('/topic/turret-status', message);
  }

  broadcastAllTurretStatuses(turrets: Turret[]) {
    if (!this.stompService) return;
    const message = turrets.map((t) => ({
      turretId: t.id,
      turretName: t.name,
      callState: t.callState,
      ipAddress: t.ipAddress,
      active: t.active,
      timestamp: new Date().toISOString(),
    }));
    this.stompService.broadcast('/topic/turret-status', message);
  }

  broadcastDisconnect(alert: DisconnectAlert) {
    if (!this.stompService) return;
    this.stompService.broadcast('/topic/disconnect', {
      ...alert,
      disconnectTime: alert.disconnectTime.toISOString(),
    });
  }

  broadcastCrmDeal(deal: CrmDealEvent) {
    if (!this.stompService) return;
    this.stompService.broadcast('/topic/crm-deals', deal);
  }
}
