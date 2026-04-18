import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn, ManyToOne, JoinColumn } from 'typeorm';
import { IpPhone } from './ip-phone.entity';

@Entity('ip_phone_audit')
export class IpPhoneAudit {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'device_identifier', length: 100, nullable: true })
  deviceIdentifier: string;

  @Column({ name: 'call_id', length: 100, nullable: true })
  callId: string;

  @Column({ name: 'party_number', length: 50, nullable: true })
  partyNumber: string;

  @Column({ name: 'state', length: 50, nullable: true })
  state: string;

  @Column({ name: 'call_disconnect_date_time', nullable: true })
  callDisconnectDateTime: Date;

  @Column({ name: 'event_type', length: 50, nullable: true })
  eventType: string;

  @Column({ length: 255, nullable: true })
  details: string;

  @CreateDateColumn({ name: 'created_on' })
  createdOn: Date;

  @ManyToOne(() => IpPhone, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'ip_phone_id' })
  ipPhone: IpPhone;
}
