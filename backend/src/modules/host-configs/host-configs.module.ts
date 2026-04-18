import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { HostConfigsController } from './host-configs.controller';
import { HostConfigsService } from './host-configs.service';
import { HostIpConfig } from '../../entities/host-ip-config.entity';

@Module({
  imports: [TypeOrmModule.forFeature([HostIpConfig])],
  controllers: [HostConfigsController],
  providers: [HostConfigsService],
  exports: [HostConfigsService],
})
export class HostConfigsModule {}
