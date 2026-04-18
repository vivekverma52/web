import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, UpdateDateColumn } from 'typeorm';

@Entity('host_ip_configs')
export class HostIpConfig {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'host_name', length: 100 })
  hostName: string;

  @Column({ name: 'ip_address', length: 45 })
  ipAddress: string;

  @Column({ nullable: true })
  port: number;

  @Column({ name: 'config_type', length: 50, nullable: true })
  configType: string;

  @Column({ default: true })
  active: boolean;

  @Column({ length: 255, nullable: true })
  description: string;

  @CreateDateColumn({ name: 'created_on' })
  createdOn: Date;

  @UpdateDateColumn({ name: 'updated_on' })
  updatedOn: Date;
}
