import {
  Entity, PrimaryGeneratedColumn, Column, CreateDateColumn,
  ManyToOne, JoinColumn, Index,
} from 'typeorm';
import { Turret } from './turret.entity';

@Entity('call_audit')
@Index(['startTime'])
@Index(['callState'])
export class CallAudit {
  @PrimaryGeneratedColumn()
  id: number;

  @Column({ name: 'call_id', length: 100, nullable: true })
  callId: string;

  @Column({ name: 'turret_name', length: 100, nullable: true })
  turretName: string;

  @Column({ name: 'line_name', length: 50, nullable: true })
  lineName: string;

  @Column({ name: 'party_number', length: 50, nullable: true })
  partyNumber: string;

  @Column({ name: 'party_name', length: 100, nullable: true })
  partyName: string;

  @Column({ name: 'contact_name', length: 100, nullable: true })
  contactName: string;

  @Column({ name: 'system_name', length: 100, nullable: true })
  systemName: string;

  @Column({ name: 'call_direction', length: 20, nullable: true })
  callDirection: string;

  @Column({ name: 'call_state', length: 20, nullable: true })
  callState: string;

  @Column({ name: 'start_time', nullable: true })
  startTime: Date;

  @Column({ name: 'end_time', nullable: true })
  endTime: Date;

  @Column({ name: 'call_duration', nullable: true })
  callDuration: number;

  @CreateDateColumn({ name: 'created_on' })
  createdOn: Date;

  @ManyToOne(() => Turret, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'turret_id' })
  turret: Turret;
}
