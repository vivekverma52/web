import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { WebsocketService } from './websocket.service';
import { StompService } from './stomp.service';
import { TurretStatusScheduler } from './turret-status.scheduler';
import { MockSimulatorService } from './mock-simulator.service';
import { Turret } from '../../entities/turret.entity';

@Module({
  imports: [TypeOrmModule.forFeature([Turret])],
  providers: [WebsocketService, StompService, TurretStatusScheduler, MockSimulatorService],
  exports: [WebsocketService, StompService],
})
export class WebsocketModule {}
