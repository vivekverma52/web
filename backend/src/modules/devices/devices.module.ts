import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { DevicesController } from './devices.controller';
import { DevicesService } from './devices.service';
import { IpPhone } from '../../entities/ip-phone.entity';
import { Location } from '../../entities/location.entity';
import { IpPhoneDisconnect } from '../../entities/ip-phone-disconnect.entity';
import { WebsocketModule } from '../websocket/websocket.module';

@Module({
  imports: [
    TypeOrmModule.forFeature([IpPhone, Location, IpPhoneDisconnect]),
    WebsocketModule,
  ],
  controllers: [DevicesController],
  providers: [DevicesService],
  exports: [DevicesService],
})
export class DevicesModule {}
