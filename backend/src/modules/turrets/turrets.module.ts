import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { TurretsController } from './turrets.controller';
import { TurretsService } from './turrets.service';
import { Turret } from '../../entities/turret.entity';
import { Location } from '../../entities/location.entity';
import { TurretDisconnect } from '../../entities/turret-disconnect.entity';
import { WebsocketModule } from '../websocket/websocket.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([Turret, Location, TurretDisconnect]),
    WebsocketModule,
  ],
  controllers: [TurretsController],
  providers: [TurretsService],
  exports: [TurretsService],
})
export class TurretsModule {}
