import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { IpPhone } from './ip-phone.entity';

@Entity('ip_phone_disconnect')
export class IpPhoneDisconnect {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'device_identifier', length: 100, nullable: true })
  deviceIdentifier: string;

  @Column({ name: 'ip_phone_name', length: 100, nullable: true })
  ipPhoneName: string;

  @Column({ name: 'call_id', length: 100, nullable: true })
  callId: string;

  @Column({ name: 'party_number', length: 50, nullable: true })
  partyNumber: string;

  @Column({ name: 'reson', length: 255, nullable: true })
  reson: string;

  @Column({ name: 'disconnect_time', nullable: true })
  disconnectTime: Date;

  @Column({ name: 'reconnect_time', nullable: true })
  reconnectTime: Date;

  @CreateDateColumn({ name: 'created_on' })
  createdOn: Date;

  @ManyToOne(() => IpPhone, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'ip_phone_id' })
  ipPhone: IpPhone;
}
