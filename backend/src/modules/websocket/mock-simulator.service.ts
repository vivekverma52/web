import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Cron } from '@nestjs/schedule';
import { Turret, CallState } from '../../entities/turret.entity';
import { StompService } from './stomp.service';

const MOCK_TURRETS = [
  { name: 'Turret-Alpha',   ipAddress: '192.168.1.10', lines: 4, profileName: 'SIP-Profile-A', officeLocation: 'Floor 1' },
  { name: 'Turret-Beta',    ipAddress: '192.168.1.11', lines: 4, profileName: 'SIP-Profile-B', officeLocation: 'Floor 2' },
  { name: 'Turret-Charlie', ipAddress: '192.168.1.12', lines: 4, profileName: 'SIP-Profile-C', officeLocation: 'Floor 3' },
  { name: 'Turret-Delta',   ipAddress: '192.168.1.13', lines: 4, profileName: 'SIP-Profile-D', officeLocation: 'Floor 4' },
  { name: 'Turret-Echo',    ipAddress: '192.168.1.14', lines: 4, profileName: 'SIP-Profile-E', officeLocation: 'Floor 5' },
  { name: 'Turret-Foxtrot', ipAddress: '192.168.1.15', lines: 4, profileName: 'SIP-Profile-F', officeLocation: 'Floor 6' },
];

const PARTY_NUMBERS = [
  '9801234567', '9807654321', '9812345678', '9876543210',
  '9823456789', '9834567890', '9845678901', '9856789012',
];

const STATES = ['Idle', 'Ringing', 'Conversation', 'CommonHold'];

// Track per-line state
interface LineState {
  state: string;
  partyNo: string | null;
  callId: string | null;
  conversationCount: number;
  callDirection: 'INCOMING' | 'OUTGOING';
  ticksInState: number;
}

@Injectable()
export class MockSimulatorService implements OnApplicationBootstrap {
  private readonly logger = new Logger(MockSimulatorService.name);
  private lineStates = new Map<string, LineState>();
  private initialized = false;

  constructor(
    @InjectRepository(Turret) private turretRepo: Repository<Turret>,
    private stompService: StompService,
  ) {}

  async onApplicationBootstrap() {
    await this.seedMockTurrets();
    this.initLineStates();
    this.initialized = true;
    this.logger.log(`Mock simulator ready — ${MOCK_TURRETS.length} turrets, broadcasting to /topic/turret-events`);

    // When any client subscribes to /queue/turret-connections, immediately send CONNECTED for all turrets
    this.stompService.onSubscribe('/queue/turret-connections', (ws) => {
      this.logger.debug('New subscriber on /queue/turret-connections — sending all CONNECTED events');
      const subs = (this.stompService as any).subscriptions?.get('/queue/turret-connections') || [];
      const sub = subs.find((s: any) => s.ws === ws);
      const subId = sub?.id || 'sub-0';
      setTimeout(() => {
        for (const turret of MOCK_TURRETS) {
          this.stompService.sendToClient(ws, '/queue/turret-connections', subId, this.buildConnectEvent(turret));
        }
      }, 200);
    });
  }

  private async seedMockTurrets() {
    for (const mock of MOCK_TURRETS) {
      const exists = await this.turretRepo.findOne({ where: { name: mock.name } });
      if (!exists) {
        await this.turretRepo.save(
          this.turretRepo.create({
            name: mock.name,
            ipAddress: mock.ipAddress,
            port: 5060,
            totalLines: mock.lines,
            active: true,
            callState: CallState.IDLE,
            description: `Mock turret — ${mock.officeLocation}`,
          }),
        );
        this.logger.log(`Seeded mock turret: ${mock.name}`);
      }
    }
  }

  private initLineStates() {
    for (const turret of MOCK_TURRETS) {
      for (let i = 1; i <= turret.lines; i++) {
        const key = `${turret.name}-L${i}`;
        this.lineStates.set(key, {
          state: 'Idle',
          partyNo: null,
          callId: null,
          conversationCount: 0,
          callDirection: 'INCOMING',
          ticksInState: 0,
        });
      }
    }
  }

  private buildConnectEvent(turret: typeof MOCK_TURRETS[0], action = 'CONNECTED', isActive = true) {
    return {
      type: 'TURRET_EVENT',
      action,
      turretName: turret.name,
      ipAddress: turret.ipAddress,
      port: 5060,
      notificationIp: turret.ipAddress,
      notificationPort: 5061,
      status: isActive ? 'ACTIVE' : 'INACTIVE',
      reason: isActive ? '' : 'Network timeout',
      message: `${turret.name} ${action.toLowerCase()}`,
      turretId: turret.name,
      profileName: turret.profileName,
      noOfChannel: turret.lines,
      longitude: '77.2090',
      latitude: '28.6139',
      officeLocation: turret.officeLocation,
      isActive,
      isDeleted: false,
      timestamp: new Date().toISOString(),
      eventTimestamp: Date.now(),
    };
  }

  @Cron('*/3 * * * * *') // every 3 seconds
  simulateTurretEvents() {
    if (!this.initialized) return;

    const updates: any[] = [];

    for (const [lineKey, lineState] of this.lineStates.entries()) {
      const [turretName, lineNo] = lineKey.split(/-(?=L)/);
      lineState.ticksInState++;

      const next = this.nextState(lineState);
      if (next !== lineState.state) {
        lineState.state = next;
        lineState.ticksInState = 0;

        if (next === 'Ringing') {
          lineState.partyNo = this.randomPartyNo();
          lineState.callId = this.randomCallId();
          lineState.callDirection = Math.random() > 0.3 ? 'INCOMING' : 'OUTGOING';
          lineState.conversationCount = 0;
        } else if (next === 'Conversation') {
          lineState.conversationCount++;
        } else if (next === 'Idle') {
          lineState.partyNo = null;
          lineState.callId = null;
          lineState.conversationCount = 0;
        }
      }

      const payload = {
        turretName,
        lineNo,
        partyNo: lineState.partyNo,
        deviceName: turretName,
        callId: lineState.callId,
        state: lineState.state,
        timestamp: new Date().toISOString(),
        conversationCount: lineState.conversationCount,
        callDirection: lineState.callDirection,
      };

      updates.push(payload);
      this.stompService.broadcast('/topic/turret-events', payload);
    }
  }

  @Cron('*/45 * * * * *') // every 45 seconds — simulate a random disconnect/reconnect
  simulateDisconnectWarning() {
    if (!this.initialized || Math.random() > 0.3) return;

    const turret = MOCK_TURRETS[Math.floor(Math.random() * MOCK_TURRETS.length)];
    this.logger.log(`Simulating disconnect warning for ${turret.name}`);

    this.stompService.broadcast('/topic/disconnect-warning', {
      message: `Network interruption detected on ${turret.name} at ${turret.officeLocation}`,
      turretName: turret.name,
    });

    setTimeout(() => {
      this.stompService.broadcast('/queue/turret-connections', this.buildConnectEvent(turret, 'DISCONNECTED', false));
      setTimeout(() => {
        this.stompService.broadcast('/queue/turret-connections', this.buildConnectEvent(turret, 'CONNECTED', true));
      }, 8000);
    }, 5000);
  }

  private nextState(line: LineState): string {
    const { state, ticksInState } = line;
    const rand = Math.random();

    switch (state) {
      case 'Idle':
        // 15% chance to start ringing each tick
        return rand < 0.15 ? 'Ringing' : 'Idle';
      case 'Ringing':
        if (ticksInState > 4) return 'Idle'; // no answer after ~12s
        return rand < 0.4 ? 'Conversation' : 'Ringing'; // 40% chance answered
      case 'Conversation':
        if (ticksInState > 10) return 'Idle'; // call ends after ~30s
        if (rand < 0.08) return 'CommonHold'; // 8% chance put on hold
        return 'Conversation';
      case 'CommonHold':
        if (ticksInState > 5) return 'Conversation'; // resume after ~15s
        return rand < 0.2 ? 'Conversation' : 'CommonHold';
      default:
        return 'Idle';
    }
  }

  private randomPartyNo(): string {
    return PARTY_NUMBERS[Math.floor(Math.random() * PARTY_NUMBERS.length)];
  }

  private randomCallId(): string {
    return `call-${Date.now()}-${Math.floor(Math.random() * 9999)}`;
  }
}
